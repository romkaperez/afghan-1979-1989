'use strict';
// ======================= THE SHELLS OF A TANK =======================
// The T-62 and the M60 carry four kinds, keys 1-4. The sabot: a steel dart, very fast and flat; it goes through a tank from the side at once,
// from the front with the second hit, and does little to men. HEAT: the same hole at any range and angle, good against light armour. High
// explosive: splinters fourteen metres around, against men, guns and houses. Shrapnel bursts 30 m before what it is aimed at and sweeps the
// men ahead. Changing the shell in the barrel takes time. The rack is filled beside an ammunition truck (F), slowly at one's own base.
// The crews of the AI choose for themselves and do not count. The BMP-1 has two, keys 1 and 2: a HEAT
// grenade and a slow splinter one that flies in a high arc. (Loaded before mp.js: the network knows a shell by its number in PSPEC.)
const TK_K = { tank: ['apds', 'heat', 'he', 'shr'], bmp: ['bheat', 'bhe'], t64: ['apds', 'heat', 'he', 'shr', 'cobra'], spg: ['hhe', 'hheat'], asu: ['aap', 'aheat', 'ahe'] }, TK = { swap: 4, arm: 30, far: 80, cone: 0.93, gap: 2.5, fill: 0, say: 0 };
const TK_N = { t62: [12, 8, 16, 4], m60: [18, 13, 24, 8], bmp: [24, 16] };
const tkMesh = (r, len, col, nose, fins) => () => { const g = new THREE.Group(), m = smat(col); tubeZ(g, r, len, m, 0, 0, 0, 8); part(g, new THREE.ConeGeometry(r, nose, 8), m, 0, 0, -len / 2 - nose / 2, -Math.PI / 2); if (fins) for (let i = 0; i < 2; i++) part(g, BOX(0.012, r * 5, 0.09), m, 0, 0, len / 2, 0, 0, i * Math.PI / 2); return g; };
// bl: what the blast itself does, dmg: the hit; thru: branches do not stop it
Object.assign(PSPEC, {
  tk_apds: { v: 1500, g: 9.8, size: 0.9, r: 2.5, dmg: 800, bl: 60, kind: 'ap', life: 3, trail: 0, tk: 1, thru: 1, mesh: tkMesh(0.022, 0.5, 0x55585c, 0.12, true) },
  tk_heat: { v: 950, g: 9.8, size: 2.4, r: 6, dmg: 1200, bl: 420, kind: 'heat', life: 4, trail: 0, tk: 1, mesh: tkMesh(0.05, 0.34, 0x4a5238, 0.2, true) },
  tk_he: { v: 780, g: 9.8, size: 3.3, r: 14, dmg: 750, bl: 700, kind: 'blast', life: 5, trail: 0, tk: 1, mesh: tkMesh(0.056, 0.36, 0x5a5f3e, 0.16) },
  tk_shr: { v: 800, g: 9.8, size: 1.5, r: 4, dmg: 200, bl: 160, kind: 'blast', life: 3, trail: 0, tk: 1, shr: 1, mesh: tkMesh(0.056, 0.36, 0x6b5a2e, 0.12) },
  tk_bheat: { v: 665, g: 9.8, size: 2, r: 5, dmg: 620, bl: 260, kind: 'heat', life: 4, trail: 0, tk: 1, mesh: tkMesh(0.036, 0.4, 0x4a5238, 0.18, true) },
  tk_bhe: { v: 290, g: 9.8, size: 2.5, r: 10, dmg: 420, bl: 400, kind: 'blast', life: 8, trail: 0, tk: 1, mesh: tkMesh(0.036, 0.4, 0x5a5f3e, 0.12, true) },
});
const TK_TX = {
  apds: [{ ru: 'Подкалиберный', uk: 'Підкаліберний', en: 'Sabot' }, { ru: 'против танков, лучше в борт', uk: 'проти танків, краще в борт', en: 'against tanks, best into the side' }],
  heat: [{ ru: 'Кумулятивный', uk: 'Кумулятивний', en: 'HEAT' }, { ru: 'против любой брони', uk: 'проти будь-якої броні', en: 'against any armour' }],
  he: [{ ru: 'Осколочно-фугасный', uk: 'Осколково-фугасний', en: 'High explosive' }, { ru: 'против пехоты, пушек и домов', uk: 'проти піхоти, гармат і будинків', en: 'against men, guns and houses' }],
  shr: [{ ru: 'Шрапнель', uk: 'Шрапнель', en: 'Shrapnel' }, { ru: 'против пехоты в поле', uk: 'проти піхоти в полі', en: 'against men in the open' }],
  bheat: [{ ru: 'Кумулятивный', uk: 'Кумулятивний', en: 'HEAT' }, { ru: 'против брони', uk: 'проти броні', en: 'against armour' }],
  bhe: [{ ru: 'Осколочный', uk: 'Осколковий', en: 'High explosive' }, { ru: 'против пехоты, летит по дуге', uk: 'проти піхоти, летить дугою', en: 'against men, flies in an arc' }],
  none: { ru: 'этих снарядов больше нет', uk: 'цих снарядів більше немає', en: 'none left' }, empty: { ru: 'Снаряды кончились: к машине с патронами (F) или на базу', uk: 'Снаряди скінчилися: до машини з набоями (F) або на базу', en: 'Out of shells: go to an ammunition truck (F) or to your base' },
  front: { ru: 'Лобовая броня держит: бей в борт', uk: 'Лобова броня тримає: бий у борт', en: 'The front armour holds: hit the side' }, hint: { ru: 'снаряд: ', uk: 'снаряд: ', en: 'shell: ' }, load: { ru: 'заряжаем', uk: 'заряджаємо', en: 'loading' },
};
const TK_S = { apds: { ru: 'Подкал.', uk: 'Підкал.', en: 'Sabot' }, heat: { ru: 'Кумул.', uk: 'Кумул.', en: 'HEAT' }, he: { ru: 'Фугас', uk: 'Фугас', en: 'HE' }, shr: { ru: 'Шрапн.', uk: 'Шрапн.', en: 'Shrap.' } };   // for the buttons of a phone
TK_S.bheat = TK_S.heat; TK_S.bhe = { ru: 'Оскол.', uk: 'Оскол.', en: 'HE' };
const tkIs = u => !!(u && u.S && (u.S.gun === 'shell115' || u.S.gun === 'he73' || u.S.spg));
const tkL = u => u.S.gun === 'he73' ? TK_K.bmp : u.S.arc ? TK_K.asu : u.S.spg ? TK_K.spg : u.type === 't64' ? TK_K.t64 : TK_K.tank, tkNum = u => TK_N[u.type] || (u.S.gun === 'he73' ? TK_N.bmp : TK_N.t62);
const tkOf = u => u.tk || (u.tk = { k: 0, n: tkNum(u).slice() });
const tkName = (u, i) => Lx(TK_TX[tkL(u)[i]][0]);
const tkSpec = u => PSPEC['tk_' + tkL(u)[tkOf(u).k]];
const tkFeet = u => { const S = tkSpec(u); return S.kind === 'blast' && !S.shr; };   // a splinter shell is laid at the feet: past a man it would fly on
const tkDrop = (u, R) => { const S = tkSpec(u), t = R / S.v; return S.g * t * t / 2; };   // how far the shell falls on its way
function tkPick(u, i) {
  const T = tkOf(u); if (T.k === i) return; if (!(T.n[i] > 0)) return HUD.msg(tkName(u, i) + ': ' + Lx(TK_TX.none));
  T.k = i; u.reload = Math.max(u.reload || 0, u.S.gun === 'he73' ? 2.5 : TK.swap); SND.clank(u.pos); HUD.msg(tkName(u, i) + ' — ' + Lx(TK_TX[tkL(u)[i]][1]));
}
function tkFill(u) { const T = tkOf(u), N = tkNum(u); let n = 0; N.forEach((m, i) => { if (T.n[i] < m) { T.n[i] = m; n++; } }); return n > 0; }
function tkHud(u) { if (!tkIs(u)) return ''; const T = tkOf(u); return `<div class="slots">${tkL(u).map((k, i) => `<span class="${i === T.k ? 'on' : ''}">${i + 1} ${tkName(u, i)} ${T.n[i]}</span>`).join('')}</div>`; }
const _tkKey = playerKey;
playerKey = function (code) {
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(code), u = PL.veh; if (i >= 0 && GAME.state === 'play' && PL.body && PL.body.alive && !PL.ride && tkIs(u) && i < tkL(u).length) return tkPick(u, i);
  return _tkKey(code);
};
// the crew of the AI: what to load for this target
function tkChoose(u) {
  const T = u.ai && u.ai.target; if (u.S.gun === 'he73') return T && T.alive && T.kind !== 'man' && (isAir(T) || T.arm > 0) ? 0 : 1; if (!T || !T.alive) return 2;
  if (T.kind !== 'man') return isAir(T) ? 1 : T.arm >= 3 ? Math.random() < 0.7 ? 0 : 1 : T.arm > 0 ? 1 : 2;
  const d = T.pos.distanceTo(u.pos); let n = 0; if (d > 60 && d < 450) for (const m of UNITS) if (m.kind === 'man' && m.alive && m.side === T.side && !m.inVeh && Math.abs(m.pos.x - T.pos.x) < 12 && Math.abs(m.pos.z - T.pos.z) < 12) n++;
  return n >= 3 && Math.random() < 0.4 ? 3 : 2;
}
const _tkFire = vehFire;
vehFire = function (u, which = 'main') {
  if (which !== 'main' || !tkIs(u)) return _tkFire(u, which); if (u.reload > 0) return false; const T = tkOf(u);
  if (!u.player) T.k = tkChoose(u);
  else if (!(T.n[T.k] > 0)) {   // the last one of its kind is gone: the next kind, if there is any
    const i = T.n.findIndex(n => n > 0); if (i >= 0) tkPick(u, i); else if ((GAME.t || 0) > TK.say || TK.say > (GAME.t || 0) + 5) { TK.say = (GAME.t || 0) + 3; HUD.msg(Lx(TK_TX.empty)); } return false;
  }
  const type = 'tk_' + tkL(u)[T.k], o = muzzleWorld(u), d = muzzleDir(u); u.reload = u.S.gun === 'he73' ? 3.5 : u.S.rel || 6.5;
  if (u.player) { if (!CHEAT.ammo) T.n[T.k]--; } else { const e = 0.003 / DIFF.acc; d.x += rand(-e, e); d.y += rand(-e, e); d.z += rand(-e, e); d.normalize(); }
  const sh = launch(type, o.clone().addScaledVector(d, 0.3), d.clone().multiplyScalar(PSPEC[type].v), u); if (sh.S.guided) amGuide(sh, u); muzzleFx(o, d, true); SND.cannon(o); flashLight(o, 30, 30, 0.08); u.recoil = 1; if (u.player) CAM.shake = Math.max(CAM.shake, 0.5); return true;
};
const _tkAim = aimTurret; aimTurret = function (u, p, dt) { if (tkIs(u)) p = V3(p.x, p.y - (!u.player && u.ai && u.ai.target && u.ai.target.kind === 'man' && tkFeet(u) ? 0.8 : 0) + tkDrop(u, Math.min(2500, p.distanceTo(u.pos))), p.z); return _tkAim(u, p, dt); };
// what the hit itself does: the dart depends on where it strikes, and flies clean through thin armour
function tkHit(p, u, dir) {
  const S = p.S; if (!S.tk) return S.dmg * (S.kind === 'ap' ? 1 : 0.6); if (S.kind !== 'ap') return S.dmg * (S.kind === 'heat' && u.kind === 'veh' && u.S.front && -(dir.x * -Math.sin(u.yaw) + dir.z * -Math.cos(u.yaw)) > 0.7 ? 0.42 : 0.6); if (u.kind !== 'veh') return S.dmg; if (u.arm < 3) return S.dmg * 0.45;
  const c = -(dir.x * -Math.sin(u.yaw) + dir.z * -Math.cos(u.yaw)), k = c > 0.7 ? u.S.front || 0.7 : c < -0.7 ? 1.3 : 1.15; if (k < 1 && p.owner && p.owner.player && u.hp > S.dmg * 0.8) HUD.msg(Lx(TK_TX.front)); return S.dmg * k;
}
// ---- shrapnel ----
function tkSoon(p, dir, step) {   // is what it flies at near enough? then it bursts here
  if (!p.S.shr || p.t < 0.015) return false; const r = castRay(p.pos, dir, step + TK.arm, p.owner); return !!r && r.t < TK.arm + 1;
}
const _tkR = V3();
function tkBurst(p) {
  const d = p.vel.clone().normalize(), o = p.pos.clone(); o.y = Math.max(o.y, groundH(o.x, o.z) + 1) + 3; const f = V3().copy(p.pos).addScaledVector(d, TK.arm); d.copy(f).sub(o).normalize();   // over their heads
  for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), s = rand(0, 0.26), v = rand(110, 190), q = _tkR.set(d.x + Math.cos(a) * s, d.y + Math.sin(a) * s * 0.7, d.z + Math.sin(a + 1) * s).normalize(); FIRE.add(o.x, o.y, o.z, q.x * v, q.y * v, q.z * v, rand(0.18, 0.34), 0.16, 0.05, 0xffe6a0, 0xff9a40, 1, 0, 0.3, -9.8); if (i % 2) { const r = castRay(o, q, TK.far, p.owner); if (r && r.type === 'ground') SMOKE.add(o.x + q.x * r.t, o.y + q.y * r.t + 0.1, o.z + q.z * r.t, 0, rand(1, 2.5), 0, rand(0.6, 1.1), 0.25, 1.1, 0x8a7a5c, 0xa89a7c, 0.7, 0, 0.8, 2); } }
  for (const u of UNITS.slice()) {
    if (!u.alive || u.inVeh || u.kind !== 'man' && u.arm > 0) continue; const c = unitCenter(u, V3()), q = c.clone().sub(o), L = q.length(); if (L > TK.far || L < 0.5) continue; q.divideScalar(L); if (q.dot(d) < TK.cone) continue;
    const r = castRay(o, q, L, p.owner); if (r && r.type !== 'unit' && r.t < L - 1) continue;
    const low = u.kind !== 'man' ? 1 : u.prone ? 0.45 : u.crouch ? 0.75 : 1; damage(u, (u.kind === 'man' ? 150 : 90) * (1 - 0.6 * L / TK.far) * low * rand(0.75, 1.25), 'bullet', p.owner, 'body', q);
  }
}
const _tkExplode = explode; explode = function (p, at, hit) { if (p.S.shr && !p.burst) tkBurst(p); return _tkExplode(p, at, hit); };
// ---- at one's own base the rack fills by itself, one shell of each kind every few seconds ----
const _tkMis = updateMission;
updateMission = function (dt) {
  _tkMis(dt); const u = PL.veh; if ((TK.fill -= dt) > 0) return; TK.fill = TK.gap; if (!tkIs(u) || Math.abs(u.speed) > 1.5 || !MAP.bases) return; const b = MAP.bases[PL.side]; if (!b || Math.hypot(b.x - u.pos.x, b.z - u.pos.z) > 70) return;
  const T = tkOf(u), N = tkNum(u); let n = 0; N.forEach((m, i) => { if (T.n[i] < m) { T.n[i]++; n++; } }); if (n) SND.clank(u.pos);
};
// ---- the gunner's range: an enemy right beside the crosshair gives it, not the ground far behind him (a slow shell would fly over his head) ----
const _tkPoint = vehAimPoint, _tkD = V3(), _tkC = V3();
vehAimPoint = function () {
  const p = _tkPoint(), u = PL.veh; if (!tkIs(u)) return p; const o = camera.position, R = p.distanceTo(o), d = _tkD.copy(p).sub(o).divideScalar(R || 1); let b = null, bo = 1e9, bl = 0;
  for (const t of UNITS) {
    if (!t.alive || t === u || t.inVeh || !enemyOf(u, t)) continue; const c = unitCenter(t, _tkC).sub(o), L = c.dot(d); if (L < 15 || L > R - 3) continue;
    const off = Math.sqrt(Math.max(0, c.lengthSq() - L * L)); if (off < Math.max(t.kind === 'man' ? 2.5 : 4, L * 0.008) && off < bo) { b = t; bo = off; bl = L; }
  }
  if (b && losClear(V3().copy(o), unitCenter(b, V3()))) { p.copy(o).addScaledVector(d, bl); if (b.kind === 'man' && tkFeet(u)) p.y = Math.min(p.y, b.pos.y + 0.1); } return p;
};

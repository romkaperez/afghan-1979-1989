'use strict';
// ======================= THE RACE AT 100% =======================
// When the escalation reaches 100% both sides get their biggest bomb: the Tu-95 carries the Tsar Bomba, the B-52 the B53.
// Whoever drops first wins the war (the fall and the blast: doom.js). N, then 5 calls the carrier to a point; it can also be
// flown by the player himself. A carrier that is shot down is replaced after TS.again seconds. The host decides who was first.
const TS = { again: 75, back: 12000, spd: 175, alt: 1100, hp: 1500, min: 2500, lead: 700, ai: [15, 30] };
const tsPlane = side => side === 'muj' ? 'b52' : 'tu95', tsBomb = side => side === 'muj' ? 'b53' : 'tsar', tsIs = k => k === 'tsar' || k === 'b53';

// ---- the two bombs as they leave the aircraft: the blast itself is not theirs ----
function tsarMesh(R, L, col) {
  const g = new THREE.Group(), m = smat(col), n = new THREE.SphereGeometry(R, 20, 12); n.scale(1, 1, 1.25);
  tubeZ(g, R, L * 0.55, m, 0, 0, -L * 0.1, 20); part(g, n, m, 0, 0, -L * 0.375); tubeZ(g, R, L * 0.3, m, 0, 0, L * 0.325, 20, R * 0.55);
  tubeZ(g, R * 1.02, L * 0.03, smat(0xa8301e), 0, 0, -L * 0.28, 20);
  for (let i = 0; i < 4; i++) part(g, BOX(0.06, R * 2.1, L * 0.16), m, 0, 0, L * 0.42, 0, 0, i * Math.PI / 4 * 2 + Math.PI / 4);
  return g;
}
for (const [k, R, L, c] of [['tsar', 1.05, 8, 0x5a6058], ['b53', 0.64, 3.8, 0x6b7068]]) {
  PSPEC[k] = { v: 0, g: 3, size: 1, r: 1, dmg: 1, kind: 'blast', life: 30, trail: 0, bombish: 1, mesh: () => tsarMesh(R, L, c) }; PHP[k] = 1e9;
}
const _tsExplode = explode;
explode = function (p, at, hit) { if (!tsIs(p.type)) return _tsExplode(p, at, hit); scene.remove(p.mesh); };

// ---- the Tu-95: a long silver tube, swept wings, four turboprops with two propellers each turning against each other ----
function buildTu95() {
  const root = new THREE.Group(), b = grp(root), wn = grp(root), G = BSKIN.swan, z0 = -23, L = 46;
  const fn = t => { const n = clamp(t / 0.09, 0, 1), k = Math.max(0, (t - 0.68) / 0.32), e = Math.sqrt(1 - (1 - n) ** 2); return [Math.max(0.03, 1.45 * e * (1 - 0.72 * k ** 1.5)), Math.max(0.03, 1.5 * e * (1 - 0.66 * k ** 1.5)), 0.55 * k]; };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 30, 48), G));
  for (const [a, c, p, q] of [[2.2, 2.62, -20.6, -19.2], [2.66, 3.1, -20.8, -19.2], [1.75, 2.15, -20.2, -19.2]]) for (const s of [-1, 1]) part(wn, hullPatch(fn, z0, L, p, q, s * a, s * c, 0.03, 4, 4), BSKIN.win);
  part(b, hullPatch(fn, z0, L, -22.6, -21.2, -1.2, 1.2, 0.03, 5, 8), BSKIN.win);        // the navigator's glass under the nose
  tubeZ(b, 0.09, 3.2, G, 0, 0.35, -24.2, 8);                                            // the refuelling probe
  const props = [], bl = smat(0x23241f, 0.5);
  for (const s of [-1, 1]) {
    part(b, foilGeo([[0.4, -6.6, 8.6, 1.15], [7, -2.1, 6.6, 0.85, -0.1], [15, 3.6, 4.7, 0.55, -0.3], [25, 10.8, 2.9, 0.26, -0.55]], s), G, 0, 0.55, 0);
    for (const [x, z, len] of [[6.6, -6.3, 6], [14.6, -0.6, 5.2]]) {
      const y = x < 10 ? 0.35 : 0.15; tubeZ(b, 0.72, len, G, s * x, y, z + len / 2, 16, 0.55); part(b, new THREE.ConeGeometry(0.5, 1.5, 16), G, s * x, y, z - 1.35, -Math.PI / 2);
      for (const [dz, back] of [[-0.95, 0], [-0.35, 1]]) {
        const p = grp(root, s * x, y, z + dz); if (back) p.rotation.y = Math.PI;       // turned round: it spins the other way
        for (let i = 0; i < 4; i++) { const m = part(p, BOX(0.34, 2.5, 0.06), bl, Math.sin(i * Math.PI / 2) * 1.55, Math.cos(i * Math.PI / 2) * 1.55, 0, 0, 0, -i * Math.PI / 2); m.rotation.order = 'ZYX'; } props.push(p);
      }
    }
    tubeZ(b, 0.62, 9, G, s * 6.6, -0.15, 3.2, 14, 0.3);                                 // the pods the main wheels fold into
    part(b, foilGeo([[0, 16.4, 4.4, 0.42], [7.4, 21, 2, 0.18]], s), G, 0, 0.9, 0);
    decal(b, M.star, s * 18.5, 0.62, 8.6, 2.3, -Math.PI / 2); decal(b, M.star, s * 0.32, 6.0, 20.2, 1.8, 0).rotation.y = s * Math.PI / 2;
  }
  part(b, finFoil([[0, 13.6, 7.4, 0.55], [2.2, 16.2, 5.4, 0.45], [8.2, 20.4, 2.7, 0.22]]), G, 0, 1.5, 0);
  tubeZ(b, 0.55, 1.4, BSKIN.win, 0, 0.6, 22.6, 12);                                     // the tail gunner
  bake(b); bake(wn);
  const tsar = grp(root, 0, -1.55, 0.5); tsar.add(tsarMesh(1.05, 8, 0x5a6058)); tsar.visible = false;   // too big for the bay: it hangs half outside
  return { root, props, tsar, wn, muz: mark(b, 'muzzle', 0, -2.6, 0), half: V3(25, 3.4, 23), cy: 0.5, eye: V3(0, 1.0, -19.6) };
}
VSPEC.tu95 = { cls: 'plane', arm: 1, hp: 2100, build: buildTu95, bombs: 16, vmax: 257, maxV: 225, ptr: 0.32, high: true };
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('tu160') + 1, 0, 'tu95');
GEAR.tu95 = { H: 4.1, n: -14.5, m: [6.6, 3.0], r: 0.65, w: 2, ax: 2 };
CK_BOMBERS.tu95 = { name: 'Ту-95', w: 2.2, top: 0.33, panes: 4, post: 0.05, midPost: 0.07, posts: [-0.25, 0.3], blind: 0.5, brow: true, panel: 0x4f7f86, tub: 0x44666a, wall: 0x77918c, frame: 0x7f8a86, thr: 4, ped: 0.4, ctl: 'horn', fan: true, over: true, live: [-0.05, 0.08, 0.055, 2.15],
  dials: XC => [...ckGrid(-0.17, 0.14, 5, 4, 0.082, 0.078), ...[-XC, XC].flatMap(x => ckGrid(x - 0.22, -0.07, 5, 2, 0.085, 0.085)), ...ckGrid(XC - 0.2, 0.12, 4, 1, 0.1, 0.09)] };
COCKPITS.tu95 = () => buildBomberCockpit(Object.assign({ vmax: CK_VM('tu95') }, CK_BOMBERS.tu95));
ARMS.tu95 = [
  BA_('Крылатые ракеты Х-55 ×6 (G — пуск по прицелу)', 'Крилаті ракети Х-55 ×6 (G — пуск за прицілом)', 'Kh-55 cruise missiles ×6 (G — launch at the crosshair)', { id: 'cm', c: 6 }),
  BA_('ФАБ-500 ×16 — ковёр', 'ФАБ-500 ×16 — килим', 'FAB-500 ×16 — carpet', { id: 'fab500', b: 16, bk: 'fab500' }),
  BA_('ФАБ-1500 ×8 — разносит всё', 'ФАБ-1500 ×8 — рознесе все', 'FAB-1500 ×8 — levels everything', { id: 'fab1500', b: 8, bk: 'fab1500' }),
  BA_('ФАБ-9000 ×1', 'ФАБ-9000 ×1', 'FAB-9000 ×1', { id: 'fab9000', b: 1, bk: 'fab9000' }),
];
const TS_LOAD = {
  tu95: BA_('☢ ЦАРЬ-БОМБА ×1 — сброс на 100% эскалации', '☢ ЦАР-БОМБА ×1 — скидання на 100% ескалації', '☢ TSAR BOMBA ×1 — drops at 100% escalation', { id: 'super', b: 1, bk: 'tsar' }),
  b52: BA_('☢ B53 ×1 — сброс на 100% эскалации', '☢ B53 ×1 — скидання на 100% ескалації', '☢ B53 ×1 — drops at 100% escalation', { id: 'super', b: 1, bk: 'b53' }),
};
NK_PLANES.push('tu95');
const _tsArms = nkArms;
nkArms = function (on) { _tsArms(on); for (const t in TS_LOAD) { const l = ARMS[t], i = l.indexOf(TS_LOAD[t]); if (on && i < 0) l.push(TS_LOAD[t]); else if (!on && i >= 0) l.splice(i, 1); } };
const _tsLoadout = nkLoadout;
nkLoadout = function () {   // the Tu-95 is taken for the Tsar Bomba; at 100% the B-52 for the B53
  const was = nkVeh; _tsLoadout(); const L = curLoad(), M = MISSION; if (nkVeh && was !== nkVeh && (nkVeh === 'tu95' || nkVeh === 'b52' && GAME.loadRespawn && M && M.nk && M.nk.fin)) L.arm[nkVeh] = 'super';
};

// ---- the drop ----
const tsK = () => MISSION && MISSION.nk;
function tsFire(side, x, z) { const K = tsK(); if (K && K.fin && !K.over && !MP.client) nkSay('tsar', side, x, z); }   // alone or on the host: the first one counts
const _tsLaunch = launch;
launch = function (type, o, v, owner, target = null) {
  const p = _tsLaunch(type, o, v, owner, target); if (!tsIs(type) || !owner) return p;
  const c = part(p.mesh, new THREE.SphereGeometry(7, 18, 8, 0, 6.283, 0, 1.5), linMat(new THREE.MeshStandardMaterial({ color: 0xd8d2c0, side: THREE.DoubleSide, roughness: 1 })), 0, 0, 20, Math.PI / 2); c.castShadow = false;
  if (owner.player || owner.remote) tsFire(owner.side, o.x + v.x * 4, o.z + v.z * 4); return p;
};
const _tsAir = airFire;
airFire = function (u, what, aimP, target = null) {
  if (what === 'bomb' && u.player && tsIs(u.bombK) && u.ammoB > 0) {
    const K = tsK(); if (!K || !K.fin || K.over) { if (!(TS.msgT > performance.now())) { TS.msgT = performance.now() + 1500; HUD.msg(tr('tsNot').replace('#', K ? Math.floor(K.esc) : 0)); } return; }
    const F = (MAP.fields || []).find(f => f.side === u.side && Math.hypot(f.x - u.pos.x, f.z - u.pos.z) < 1500); if (F || u.onGear) { HUD.msg(tr('nkHome')); return; }
    if (u.pos.y - heightAt(u.pos.x, u.pos.z) < 800) { HUD.msg(tr('nkLow')); return; }
  }
  return _tsAir(u, what, aimP, target);
};

// ---- the called carrier ----
const tsBusy = (K, side) => K.inc.some(q => q.big && q.side === side);
function tsLaunch(x, z, side) {
  const K = tsK(); if (!K || !K.fin || K.over || K.big[side] > 0 || tsBusy(K, side)) return null;
  const p = V3(x, heightAt(x, z), z), a = strikeHeading(p, 2), sx = x + Math.sin(a) * TS.back, sz = z + Math.cos(a) * TS.back, u = addVeh(tsPlane(side), side, sx, sz, a, { alt: 0, crew: true });
  u.pos.y = Math.max(p.y + TS.alt, heightAt(sx, sz) + 400); u.speed = TS.spd; u.hp = u.maxHp = TS.hp; u.ammoB = 1; u.ammoC = 0; u.bombK = tsBomb(side);
  Object.assign(u.ai, { alt: TS.alt, strike: p, big: 4, dropT: 0, load: 1 });
  const q = u.nk = { x, z, side, t: TS.back / TS.spd, u, p: null, b: u.pos, big: 1 }; K.inc.push(q); nkSay('tgo', side, x, z); return q;
}
const _tsHeavy = callHeavy;
callHeavy = function (p, side, kind, by = null) { if (kind === 4 && !(MP.client && netLive())) { tsLaunch(p.x, p.z, side); return; } return _tsHeavy(p, side, kind, by); };
const _tsBig = bigStrike;
bigStrike = function (u, dt, tp, alt) {
  if (u.ai.big !== 4) return _tsBig(u, dt, tp, alt);
  const A = u.ai, q = u.nk, d = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z); airMove(u, dt, V3(tp.x, tp.y + alt, tp.z), TS.spd, 0.5);
  if (q) q.t = Math.max(0, d - TS.lead) / Math.max(60, u.speed);
  if (d < TS.lead && u.ammoB > 0) {
    u.ammoB = 0; launch(u.bombK, V3(0, -4, 0).applyEuler(u.root.rotation).add(u.pos), V3().copy(u.vel).multiplyScalar(0.5), u);
    const K = tsK(); if (K && q) K.inc.splice(K.inc.indexOf(q), 1); u.nk = null; tsFire(u.side, tp.x, tp.z);
  }
  if (u.ammoB <= 0) { A.done = true; A.away = V3(u.pos.x - Math.sin(u.yaw) * 6000, 0, u.pos.z - Math.cos(u.yaw) * 6000); }
};
// the rule of the race, on the host: a side without a player sends its carrier by itself
function tsRule(K, dt, men) {
  for (const a of ['sov', 'muj']) {
    if (men.has(a) || K.big[a] > 0 || tsBusy(K, a) || (K.aiB -= dt) > 0) continue;
    K.aiB = rand(...TS.ai); const b = MAP.bases[other(a)], q = nkTarget(a) || b; tsLaunch(q.x, q.z, a);
  }
}
function tsHud(K) {
  const me = PL.side, q = K.inc.find(q => q.big && q.side === me), n = tr(me === 'muj' ? 'tsB' : 'tsA');
  return `<div style="color:#ff5a3c;font-size:18px">${tr('tsRace')}</div><div>${q ? n + ': ' + tr('tsFly') + ' ' + Math.ceil(q.t) + ' ' + tr('u_s') : K.big[me] > 0 ? n + ': ' + tr('tsNext') + ' ' + Math.ceil(K.big[me]) + ' ' + tr('u_s') : n + ': ' + tr('tsUse')}</div>`;
}

// ---- N, then 5 ----
STRIKE.min[4] = TS.min;
const tsReady = () => { const K = tsK(); return !!(K && K.fin && !K.over && !(K.big[PL.side] > 0) && !tsBusy(K, PL.side)); };
const _tsDraw = strikeDraw;
strikeDraw = function () {
  _tsDraw(); if (!tsK()) return; const s = tr(PL.side === 'muj' ? 'st4M' : 'st4'), i = strikeBox.innerHTML.lastIndexOf('<br><small>');
  strikeBox.innerHTML = strikeBox.innerHTML.slice(0, i) + `<br><b style="color:#f2c94c">5</b> — <span style="${tsReady() ? 'color:#ff5a3c;font-weight:700' : 'opacity:.6'}">☢ ${s}${tsReady() ? '' : ' (' + tr('tsWait') + ')'}</span>` + strikeBox.innerHTML.slice(i);
};
const _tsKey = playerKey;
playerKey = function (code) {
  if (code === 'Digit5' && STRIKE.open && GAME.state === 'play' && PL.body && PL.body.alive && tsK()) {
    SND.click(); if (!tsReady()) { STRIKE.t = 8; HUD.msg(tr('tsNot').replace('#', Math.floor(tsK().esc))); return; }
    strikeShow(false); PL.strike = 4; if (PL.veh) { PL.callMap = null; _strikeKey('KeyN'); } else if (strikeSees()) callBomb(); else strikeMap(); return;
  }
  return _tsKey(code);
};
const _tsCall = callBomb;
callBomb = function (mp) {
  if (PL.strike !== 4) return _tsCall(mp); if (!tsK()) { PL.strike = 0; return; }
  if (!tsReady()) { HUD.msg(tr('tsNot').replace('#', Math.floor(tsK().esc))); return; }
  let p = mp; if (!p) { const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, 2500, PL.body); if (!r) { HUD.msg(tr('airNoPoint')); return; } p = V3().copy(camera.position).addScaledVector(d, r.t); }
  if (Math.hypot(p.x - nkMe().x, p.z - nkMe().z) < TS.min) { HUD.msg(tr('stClose').replace('%', TS.min)); return; }
  callHeavy(p, PL.side, 4);
};
const _tsSonic = updateSonic;
updateSonic = function (dt) { _tsSonic(dt); for (const u of UNITS) if (u.m && u.m.tsar) { u.m.tsar.visible = u.bombK === 'tsar' && u.ammoB > 0; u.m.wn.visible = CK_CUT.u !== u; } };   // (the cockpit has its own windows)

// ======================= TEXT =======================
Object.assign(NUKE_STR.ru, { veh_tu95: 'Ту-95 «Медведь»', st4: 'Ту-95 с ЦАРЬ-БОМБОЙ: конец войны', st4M: 'B-52 с бомбой B53: конец войны', tsWait: 'на 100% эскалации', tsNot: 'Главная бомба доступна только на 100% эскалации (сейчас #%)', tsRace: '☢ КТО ПЕРВЫЙ СБРОСИТ — ПОБЕДИТ', tsA: 'Ту-95 с Царь-бомбой', tsB: 'B-52 с бомбой B53', tsFly: 'до сброса', tsNext: 'новый через', tsUse: 'готов! N → 5',
  tsGo: 'Эскалация 100%! Обе стороны подняли главные бомбы. Кто первым сбросит, тот и победит!', tsOur: 'Наш самолёт с главной бомбой идёт к точке %. Прикройте его!', tsTheir: 'Враг поднял самолёт с главной бомбой, цель у точки %. Сбейте его, или мы проиграли!', tsWinR: 'Мы сбросили первыми! Это победа!', tsLoseR: 'Враг сбросил главную бомбу первым…', nkEnd: 'Враг сбросил главную бомбу первым.', doomB: 'БОМБА B53' });
Object.assign(NUKE_STR.uk, { veh_tu95: 'Ту-95 «Ведмідь»', st4: 'Ту-95 з ЦАР-БОМБОЮ: кінець війни', st4M: 'B-52 з бомбою B53: кінець війни', tsWait: 'на 100% ескалації', tsNot: 'Головна бомба доступна лише на 100% ескалації (зараз #%)', tsRace: '☢ ХТО ПЕРШИЙ СКИНЕ — ПЕРЕМОЖЕ', tsA: 'Ту-95 з Цар-бомбою', tsB: 'B-52 з бомбою B53', tsFly: 'до скидання', tsNext: 'новий через', tsUse: 'готовий! N → 5',
  tsGo: 'Ескалація 100%! Обидві сторони підняли головні бомби. Хто перший скине, той і переможе!', tsOur: 'Наш літак з головною бомбою йде до точки %. Прикрийте його!', tsTheir: 'Ворог підняв літак з головною бомбою, ціль біля точки %. Збийте його, або ми програли!', tsWinR: 'Ми скинули першими! Це перемога!', tsLoseR: 'Ворог скинув головну бомбу першим…', nkEnd: 'Ворог скинув головну бомбу першим.', doomB: 'БОМБА B53' });
Object.assign(NUKE_STR.en, { veh_tu95: 'Tu-95 «Bear»', st4: 'a Tu-95 with the TSAR BOMBA: ends the war', st4M: 'a B-52 with the B53 bomb: ends the war', tsWait: 'at 100% escalation', tsNot: 'The biggest bomb is only available at 100% escalation (now #%)', tsRace: '☢ WHOEVER DROPS FIRST WINS', tsA: 'Tu-95 with the Tsar Bomba', tsB: 'B-52 with the B53', tsFly: 'drop in', tsNext: 'a new one in', tsUse: 'ready! N → 5',
  tsGo: 'Escalation 100%! Both sides have their biggest bombs in the air. Whoever drops first wins!', tsOur: 'Our aircraft with the biggest bomb is on its way to point %. Cover it!', tsTheir: 'The enemy has launched an aircraft with its biggest bomb, heading for point %. Shoot it down or we lose!', tsWinR: 'We dropped first! Victory!', tsLoseR: 'The enemy dropped its biggest bomb first…', nkEnd: 'The enemy dropped its biggest bomb first.', doomB: 'B53 BOMB' });

'use strict';
// ======================= SOLDIERS ABOARD, LOADS UNDER THE HELICOPTER, PITS FOR VEHICLES, HINTS AT THE SIDE =======================
// O in a machine with seats calls the nearest soldiers: they run up and climb in, X lets them out. H in a Mi-8 or a UH-1 hooks
// what lies below (a tank, a parked helicopter, a gun, pallets of food or ammunition), H again sets it down. Z in armour, or the
// shovel, digs a pit with a ramp: the hull is below the ground, the gun above it. The panel at the left says what can be done now.
const TRP = { m: null, sink: null, cap: null, sl: [], pits: [], slots: [], t: 0, hT: 0, last: '', dig: null, R: 200, wait: 70 };
const TRH = { mi8: 1, uh1: 1, mi26: 1, ch47: 1 };
Object.assign(STR.ru, { veh_cfood: 'паллета с едой', veh_cammo: 'паллета с патронами', hintsL: 'Подсказки сбоку', hOn: 'показывать', hOff: 'скрыть', dm_veh: 'окоп для техники', digVeh: 'Копаешь окоп для техники…', digVehOk: 'Окоп готов: заезжай по спуску, корпус скроется под землёй' });
Object.assign(STR.uk, { veh_cfood: 'палета з їжею', veh_cammo: 'палета з набоями', hintsL: 'Підказки збоку', hOn: 'показувати', hOff: 'сховати', dm_veh: 'окоп для техніки', digVeh: 'Копаєш окоп для техніки…', digVehOk: 'Окоп готовий: заїжджай спуском, корпус сховається під землею' });
Object.assign(STR.en, { veh_cfood: 'pallet of food', veh_cammo: 'pallet of ammunition', hintsL: 'Hints at the side', hOn: 'show', hOff: 'hide', dm_veh: 'pit for a vehicle', digVeh: 'Digging a pit for a vehicle…', digVehOk: 'The pit is ready: drive in down the ramp, the hull is below the ground' });

// ---- the pallets ----
function trPallet(food) {
  const root = new THREE.Group(), b = grp(root), box = (w, h, d, k, x, y, z, ry = 0) => part(b, BOX(w, h, d), supMat(k), x, y, z, 0, ry, 0);
  for (const z of [-0.75, 0, 0.75]) part(b, BOX(2.3, 0.12, 0.12), MAT.wood, 0, 0.06, z);
  for (let i = 0; i < 9; i++) part(b, BOX(0.2, 0.04, 1.75), MAT.wood, -1.04 + i * 0.26, 0.14, 0);
  if (food) {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) box(0.68, 0.34, 0.72, (i + j) % 2 ? 'card' : 'ration', (i - 1) * 0.72, 0.34 + j * 0.35, s * 0.39, (i * 2 + j) % 3 * 0.03);
    for (let i = 0; i < 3; i++) { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(0.34, 0.16, 0.5); part(b, g, M.tarp, (i - 1) * 0.68, 1.34, 0, 0, i * 0.5, 0); }
  } else {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) for (const s of [-1, 1]) box(1.02, 0.26, 0.74, j === 3 ? 'rpg' : 'ammo', (i - 0.5) * 1.07, 0.3 + j * 0.275, s * 0.4, (i + j) % 3 * 0.02);
    for (let i = 0; i < 5; i++) part(b, CYL(0.065, 0.065, 0.95, 12), M.greenD, -0.4 + i * 0.2, 1.33, 0, Math.PI / 2);
  }
  for (const x of [-0.6, 0.6]) { part(b, BOX(0.06, 0.02, 1.68), M.black, x, food ? 1.26 : 1.27, 0); for (const s of [-1, 1]) part(b, BOX(0.06, 1.12, 0.02), M.black, x, 0.7, s * 0.82); }   // the straps
  bake(b); return { root, half: V3(1.15, 0.7, 0.9), cy: 0.7 };
}
VSPEC.cfood = { cls: 'static', arm: 0, hp: 160, build: () => trPallet(true), sup: 'food', load: true };
VSPEC.cammo = { cls: 'static', arm: 0, hp: 140, build: () => trPallet(false), sup: 'ammo', load: true, boom: 6 };
// at each base: one of each, and an empty helicopter. What was taken away comes again after a while
function trSpot(b, r0, clear) {
  for (let r = r0; r < 95; r += 4) for (let i = 0; i < 14; i++) {
    const x = b.x + Math.cos(i * 0.449 + 0.3) * r, z = b.z + Math.sin(i * 0.449 + 0.3) * r, p = V3(x, groundH(x, z), z);
    if (waterAt(x, z) > p.y - 0.3 || Math.abs(x - roadX(z)) < 7 + clear || normalAt(x, z, _v1).y < 0.95 || collideCircle(p, clear)) continue;
    if (UNITS.some(u => u.kind === 'veh' && Math.hypot(u.pos.x - x, u.pos.z - z) < clear + 5) || CH.list.some(C => Math.hypot(C.x - x, C.z - z) < clear + 2)) continue;
    return { x, z };
  } return null;
}
function trStart() {
  TRP.m = MISSION; TRP.slots = []; TRP.sl.length = 0; TRP.pits = []; TRP.sink = TRP.dig = TRP.cap = null; TRP.t = 0; if (!MISSION || !MAP || !MAP.bases || MP.client) return;
  for (const side of ['sov', 'muj']) if (MAP.bases[side]) for (const type of ['cfood', 'cammo', side === 'sov' ? 'mi8' : 'uh1', side === 'sov' ? 'mi26' : 'ch47']) TRP.slots.push({ side, type, b: MAP.bases[side], u: null, t: 0, all: [] });
}
function trSlots() {
  for (const S of TRP.slots) {
    S.all = S.all.filter(u => u.alive && UNITS.includes(u)); const heli = !VSPEC[S.type].load, bigH = !!VSPEC[S.type].hold;
    if (S.u && (!S.u.alive || !UNITS.includes(S.u) || S.u.hung || S.u.player || Math.hypot(S.u.pos.x - S.x, S.u.pos.z - S.z) > 40)) { S.u = null; S.t = heli ? 240 : 90; }
    if (S.u || (S.t -= 1) > 0 || S.all.length >= (bigH ? 1 : heli ? 2 : 4)) continue;
    const q = trSpot(S.b, bigH ? 44 : heli ? 26 : 12, bigH ? 15 : heli ? 9 : 2.2); if (!q) { S.t = 60; continue; }
    S.x = q.x; S.z = q.z; S.u = addVeh(S.type, S.side, q.x, q.z, 0.4, heli ? { alt: 0.3, crew: false } : { crew: false }); if (!heli) S.u.stock = 20; S.all.push(S.u);
  }
}
// a helicopter nobody sits in stands where it was left
const _trAir = updateAir;
updateAir = function (u, dt) {
  if (u.cls !== 'heli' || !u.alive || u.falling || u.player || u.crew || u.loose) return _trAir(u, dt);
  if (u.voice) { killVoice(u.voice); u.voice = null; } if (u.m.disc) u.m.disc.material.opacity = 0; if (u.hung) return;
  const g = heightAt(u.pos.x, u.pos.z) + 0.3; u.vel.set(0, Math.max(-6, u.vel.y - 9.8 * dt), 0); u.pos.y = Math.max(g, u.pos.y + u.vel.y * dt); if (u.pos.y <= g) u.vel.y = 0;
  u.speed = 0; const k = Math.min(1, dt * 4); u.pitch += (0 - u.pitch) * k; u.roll += (0 - u.roll) * k; placeVeh(u, dt);
};

// ---- the nearest soldiers climb in ----
const trIn = v => { let n = 0; for (const m of UNITS) if (m.inVeh === v && m.passenger && m.alive) n++; return n; };
const trFree = v => (v.S.seats || 0) - Math.max(v.remote ? 0 : v.cargo || 0, trIn(v));
const trLow = v => !isAir(v) || v.onGear || v.pos.y - heightAt(v.pos.x, v.pos.z) < 3;
const trFit = (m, v) => m.kind === 'man' && m.alive && m.side === v.side && m.ai && !m.isPlayer && !m.player && !m.remote && !m.mirror && !m.inVeh && !m.chute && !m.brd && !m.evac && !m.post && !m.swim;
function trDoor(v, out) {   // behind a carrier and a plane, at the left side of a helicopter
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), heli = v.cls === 'heli' && !v.S.hold, b = heli ? 0 : v.S.hold ? v.S.hold.z + v.S.hold.foot : (v.m.half.z || 3) + 1, s = heli ? 2.4 : 0;
  return out.set(v.pos.x - fx * b + fz * s, 0, v.pos.z - fz * b - fx * s);
}
function trCall(v) {   // how many set off
  const n = trFree(v); if (n <= 0) return 0; const L = [];
  for (const m of UNITS) if (trFit(m, v)) { const d = Math.hypot(m.pos.x - v.pos.x, m.pos.z - v.pos.z); if (d < TRP.R) L.push([d, m]); }
  L.sort((a, b) => a[0] - b[0]);
  for (const [, m] of L.slice(0, n)) {
    if (m.squad) { m.squad.men = m.squad.men.filter(q => q !== m); m.squad = null; }
    const A = m.ai; m.brd = { v, t: 0, fol: A.mode === 'follow' && A.leader === PL.body ? A.off : null, L: { alive: true, pos: V3(), yaw: v.yaw } }; m.evac = true;   // (evac: the others who give orders leave him alone)
    A.mode = 'follow'; A.leader = m.brd.L; A.off = V3(); A.target = null; A.goal = null; trDoor(v, m.brd.L.pos);
  }
  return Math.min(n, L.length);
}
function trStay(m) {   // he does not get in after all
  const f = m.brd.fol; m.brd = null; m.evac = false; if (f && PL.body) { Object.assign(m.ai, { mode: 'follow', leader: PL.body, off: f }); return; }
  m.ai.leader = null; m.ai.mode = 'hold'; m.ai.home = m.pos.clone(); if (MISSION && MISSION.pts) orderUnit(m);
}
const _trMan = updateMan;
updateMan = function (m, dt) {
  const b = m.brd; if (!b) return _trMan(m, dt); const v = b.v;
  if (!m.alive) { m.brd = null; m.evac = false; return _trMan(m, dt); }
  if (!v.alive || !UNITS.includes(v) || (b.t += dt) > TRP.wait || Math.hypot(v.pos.x - m.pos.x, v.pos.z - m.pos.z) > TRP.R * 1.6 || trFree(v) <= 0) { trStay(m); return _trMan(m, dt); }
  trDoor(v, b.L.pos); b.L.yaw = v.yaw; m.ai.t = 1; m.ai.target = null; _trMan(m, dt);   // no shooting on the way: he runs
  if (trLow(v) && Math.abs(v.speed) < 4 && Math.hypot(b.L.pos.x - m.pos.x, b.L.pos.z - m.pos.z) < 3.4) {
    m.fol = b.fol; m.brd = null; m.evac = false; m.inVeh = v; m.passenger = true; m.root.visible = false; m.ai.mode = 'hold'; m.ai.leader = null; SND.clank(v.pos);
    if (v.remote) trTell(v, 1, 0); else trAboard(v);
  }
};
function trAboard(v) {
  v.cargo = (v.cargo || 0) + 1; if (PL.veh !== v) return;
  HUD.msg(Lx({ ru: `В десанте: ${v.cargo} из ${v.S.seats}`, uk: `У десанті: ${v.cargo} із ${v.S.seats}`, en: `Aboard: ${v.cargo} of ${v.S.seats}` }));
}
function trSay(v, n) {
  if (n) { HUD.msg(Lx({ ru: `Бегут к тебе: ${n}. Стой на месте`, uk: `Біжать до тебе: ${n}. Стій на місці`, en: `Running to you: ${n}. Stay where you are` })); RADIO.shout('Ко мне! Все на борт, быстро!'); }
  else HUD.msg(Lx({ ru: 'Рядом нет свободных бойцов (ближе 200 м)', uk: 'Поруч немає вільних бійців (ближче 200 м)', en: 'No free soldiers near by (within 200 m)' }));
}
function trCallKey() {
  const v = PL.veh, on = UNITS.filter(m => m.brd && m.brd.v === v);
  if (!trLow(v)) { HUD.msg(Lx({ ru: 'Сначала сядь: бойцы залезут на земле', uk: 'Спершу сядь: бійці залізуть на землі', en: 'Land first: they climb in on the ground' })); return; }
  if (on.length) { for (const m of on) trStay(m); HUD.msg(Lx({ ru: 'Отбой: бойцы остаются', uk: 'Відбій: бійці лишаються', en: 'Called off: they stay' })); return; }
  if (trFree(v) <= 0) { HUD.msg(Lx({ ru: 'Мест больше нет. X — высадить', uk: 'Місць більше немає. X — висадити', en: 'No seats left. X — let them out' })); return; }
  if (MP.client) { NET.ev.push(['bd', v.id]); return; }
  trSay(v, trCall(v));
}
function trTell(v, on, n) { const c = NET.conns.find(q => q.peer === v.owner); if (c) NET.direct.push([c, ['bn', v.lid || 0, on, n]]); }
const _trNet = netEvent;
netEvent = function (e, c) {
  if (e[0] === 'bd') { if (c) { const a = NET.av.get(c.peer + ':' + e[1]); if (a && a.alive && a.S && a.S.seats) trTell(a, 0, trCall(a)); } return; }
  if (e[0] === 'bn') { const v = c ? null : UNITS.find(u => u.id === e[1] && u.own); if (v) { if (e[2]) trAboard(v); else trSay(v, e[3] | 0); } return; }
  if (e[0] === 'cv' || e[0] === 'cw') { trCapNet(e, c); return; }
  return _trNet(e, c);
};
const _trOut = unloadTroops;   // your own squad follows you again
unloadTroops = function (v) { const F = UNITS.filter(m => m.inVeh === v && m.fol && m.alive), n = _trOut(v); for (const m of F) { if (PL.body) Object.assign(m.ai, { mode: 'follow', leader: PL.body, off: m.fol, goal: null }); m.fol = null; } return n; };

// ---- the hook of the player's helicopter ----
const trV = u => ({ tank: 20, ifv: 26, apc: 28, truck: 32, heli: 32, plane: 20 })[u.cls] || 44;   // how fast it flies with this below it
function trBelow(u) {   // what the hook can reach, or the nearest thing it could reach from closer by
  let best = null, bd = 1e9;
  for (const v of UNITS) {
    if (v.kind !== 'veh' || v === u || !v.alive || v.cls === 'plane' || v.type === 'depot' || v.player || v.remote || v.mirror || v.falling || v.hung || v.side === 'none') continue;
    if (v.cls === 'heli' && v.crew || SUP.slings.some(S => S.v === v)) continue;
    const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z); if (d < bd && d < 90) { bd = d; best = v; }
  }
  return best && { v: best, d: bd, h: u.pos.y - best.pos.y, ok: bd < 11 && u.pos.y - best.pos.y < 26 };
}
function trHook() {
  const u = PL.veh, S = u.sling;
  if (S) { trDrop(S); return; }
  const q = trBelow(u);
  if (!q) { HUD.msg(Lx({ ru: 'Внизу нечего цеплять: нужны техника, пушка, пустой вертолёт или паллета', uk: 'Унизу нічого чіпляти: потрібні техніка, гармата, порожній вертоліт або палета', en: 'Nothing to hook below: a vehicle, a gun, an empty helicopter or a pallet' })); return; }
  const v = q.v, name = tr('veh_' + v.type);
  if (!q.ok && Math.abs(v.speed) > 1 && v.crew && v.side === PL.side && q.d < 60) {   // your own crew sees the helicopter over it and stops
    v.holdT = (GAME.t || 0) + 25; HUD.msg(Lx({ ru: `${name}: экипаж останавливается. Зависни над ним и жми H`, uk: `${name}: екіпаж зупиняється. Зависни над ним і тисни H`, en: `${name}: the crew is stopping. Hover over it and press H` })); return;
  }
  if (!q.ok) { HUD.msg(Lx({ ru: `Ближе к грузу: ${name}, ${Math.round(q.d)} м в сторону, высота ${Math.round(q.h)} м (надо до 26)`, uk: `Ближче до вантажу: ${name}, ${Math.round(q.d)} м убік, висота ${Math.round(q.h)} м (треба до 26)`, en: `Closer to the load: ${name}, ${Math.round(q.d)} m aside, ${Math.round(q.h)} m up (26 at most)` })); return; }
  for (const t of TOW.slice()) if (t.v === v || t.g === v) unhitch(t);
  const i = SUP.list.findIndex(R => R.u === v); if (i >= 0) SUP.list.splice(i, 1);   // the supply truck does not drive home from under you
  v.root.updateMatrixWorld(true); const top = clamp(new THREE.Box3().setFromObject(v.root).max.y - v.root.position.y, 0.7, v.cls === 'heli' ? 4 : 3);
  const T = { u, v, top, p: V3(v.pos.x, v.pos.y + top + 0.9, v.pos.z), vel: V3(), t: 0, off: false, near: true, carry: true, me: true, foe: v.side !== PL.side, crew: i >= 0 ? false : v.crew, go: v.ai && v.ai.go };
  T.len = Math.max(SUP_ROPE, T.p.distanceTo(_spH.set(u.pos.x, u.pos.y + 0.1, u.pos.z)));
  v.evac = false; v.crew = false; v.hung = true; v.speed = 0; if (v.ai) { v.ai.go = false; v.ai.target = null; }
  u.sling = T; SUP.slings.push(T); TRP.sl.push(T); SND.clank(v.pos);
  if (T.foe) HUD.msg(Lx({ ru: `Враг на тросе: ${name}! Поднимись выше и жми H, чтобы скинуть`, uk: `Ворог на тросі: ${name}! Піднімись вище й тисни H, щоб скинути`, en: `Enemy on the hook: ${name}! Climb and press H to drop it` }));
  else HUD.msg(Lx({ ru: `На подвеске: ${name}. Поднимайся плавно. H — отцепить`, uk: `На підвісці: ${name}. Піднімайся плавно. H — відчепити`, en: `On the hook: ${name}. Climb gently. H — let go` }));
}
function trDrop(S) {
  const v = S.v, h = v.pos.y - heightAt(v.pos.x, v.pos.z);
  if (h < 2.5) { supDown(S, false); HUD.msg(Lx({ ru: 'Груз на земле: ', uk: 'Вантаж на землі: ', en: 'Load on the ground: ' }) + tr('veh_' + v.type)); }
  else { S.fall = true; S.u.sling = null; HUD.msg(Lx({ ru: 'Груз сброшен!', uk: 'Вантаж скинуто!', en: 'The load is dropped!' })); }
}
function trSling(dt) {
  for (let i = TRP.sl.length - 1; i >= 0; i--) {
    const S = TRP.sl[i], u = S.u, v = S.v;
    if (S.off || !v.alive || !UNITS.includes(v)) { v.hung = false; if (v.alive && !v.player) { v.crew = !!S.crew; if (v.ai) v.ai.go = S.go; } TRP.sl.splice(i, 1); continue; }
    if (S.fall) continue; if (!u.alive || u.falling) continue;
    if (!u.player) { trDrop(S); continue; }
    if (S.len > SUP_ROPE) S.len = Math.max(SUP_ROPE, S.len - dt * 3);   // the winch takes the slack in
    const g = heightAt(v.pos.x, v.pos.z);
    if (v.pos.y <= g + 0.02) {   // it stands on the ground: it does not swing or turn
      if (S.gy == null) S.gy = v.yaw; v.yaw = S.gy; v.pitch = v.roll = 0; v.pos.y = g; S.p.y = g + S.top + 0.9; S.vel.set(0, 0, 0); placeVeh(v, 0); S.air = false;
    } else { S.gy = null; S.air = true; const m = trV(v) * (u.S.lift || 1), s = Math.hypot(u.vel.x, u.vel.z); if (s > m) { const k = 1 - Math.min(1, dt * 1.5) * (1 - m / s); u.vel.x *= k; u.vel.z *= k; } if (u.vel.y > 7) u.vel.y = 7; }
  }
}
const _trUnits = updateUnits;
updateUnits = function (dt) { _trUnits(dt); if (TRP.sl.length) { trSling(dt); supRopes(); } };

// ---- the pit for a vehicle: type 17. Flat 8.2 x 4.7 m, a metre deep, a ramp behind it ----
DIG_MODES.push('veh'); DIG_NEED.veh = 10; DIG_TYPE.veh = 17;
const TP_ = { L: 4.1, W: 2.35, R: 2.75, D: 1.0 };
const _trBuild = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type !== 17) return _trBuild(type, x, y, z, yaw, remote);
  if (remote && DIG.list.some(D => D.k6 === 17 && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;
  x = +x.toFixed(4); z = +z.toFixed(4); yaw = +yaw.toFixed(4); if (!remote && netLive()) NET.ev.push(['dg', 17, x, 0, z, yaw]);
  if (DIG.list.length >= DIG.max) { digRemove(DIG.list.shift()); hashBuildings(); }
  const D = { type: 17, k6: 17, yy: 0, x, z, yaw, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null }, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, { L, W, R, D: d } = TP_;
  for (const [o, hl, d0] of [[0, L, d], [-L - R + 0.01, R, 0]]) { const p = { cx: x + fx * o, cz: z + fz * o, ax: fx, az: fz, hl, hw: W, d0, d1: d, D }; D.pits.push(p); PIT.list.push(p); }
  const heap = (a, b, ax, az, l, T, h) => { const cx = x + rx * a + fx * b, cz = z + rz * a + fz * b; if (PIT.list.some(p => p.D !== D && pitIn(p, cx, cz)) || Math.abs(cx - roadX(cz)) < 6) return; const g = groundH(cx, cz); digWall(D, cx, cz, ax, az, l, T, g - 0.18, g + h, MAT.earth); };
  heap(-1.25, L + 0.85, rx, rz, 2.7, 1.2, 0.2); heap(1.25, L + 0.85, rx, rz, 2.7, 1.2, 0.22);   // low in front: the gun looks over it
  for (const s of [-1, 1]) for (const b of [-2.4, 0.1, 2.6]) heap(s * (W + 0.8), b, fx, fz, 2.7, 1.25, 0.42 + (b > 0 ? 0.05 : 0));
  {   // the start of the ramp goes on a little under the turf, so no daylight shows at its edge
    const ps = [], uv = [], n = 8, P = (a, b, y) => { const px = x + rx * a + fx * b, pz = z + rz * a + fz * b; return [px, groundH(px, pz) + y, pz]; }, e = -L - 2 * R + 0.03;
    for (let i = 0; i < n; i++) { const a0 = -W + 2 * W * i / n, a1 = -W + 2 * W * (i + 1) / n, q = [P(a0, e, 0.01), P(a1, e, 0.01), P(a1, e - 1.2, -0.5), P(a0, e - 1.2, -0.5)]; for (const j of [0, 1, 2, 0, 2, 3]) { ps.push(...q[j]); uv.push(q[j][0] / 2.5, q[j][2] / 2.5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, DIG_MAT.pit); o.receiveShadow = true; D.g.add(o);
  }
  scene.add(D.g); DIG.list.push(D); TRP.pits.push(D); pitHash(); for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 20) pitMesh(E); PIT.upT = 0; return D;
};
const _trGone = digRemove; digRemove = function (D) { _trGone(D); TRP.pits = TRP.pits.filter(q => q !== D); };
const _trCheck = digCheck;
digCheck = function (kind, x, z, yaw) {
  if (kind !== 'veh') return _trCheck(kind, x, z, yaw);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  for (const b of [-9, -5, 0, 4]) for (const a of [-2.2, 0, 2.2]) {
    const px = x - fz * a + fx * b, pz = z + fx * a + fz * b, g = groundH(px, pz); if (waterAt(px, pz) - g > -0.3) return 'digWater'; if (Math.abs(px - roadX(pz)) < 6) return 'digRoad'; if (g - heightAt(px, pz) > 0.1) return 'digMeets';
    for (const q of bldNear(px, pz)) if (q.y1 > g + 0.3 && !q.low && px + 0.9 > q.x0 && px - 0.9 < q.x1 && pz + 0.9 > q.z0 && pz - 0.9 < q.z1) return 'digBlocked';
  }
  const n = _v1.set(groundH(x - 4, z) - groundH(x + 4, z), 8, groundH(x, z - 4) - groundH(x, z + 4)).normalize(); return n.y < 0.93 ? 'digSteep' : null;
};
const trPitAt = p => TRP.pits.find(D => Math.hypot(D.x - p.x, D.z - p.z) < (D.far || 13));
const _trDrive = driveVeh, _trPlace = placeVeh;   // it goes down into the pit, and the heaps of earth round it do not hold it
function trDepth(x, z) { let d = 0; for (const D of TRP.pits) if (Math.abs(D.x - x) < (D.far || 11) && Math.abs(D.z - z) < (D.far || 11)) for (const p of D.pits) d = Math.max(d, pitDepth(p, x, z) * (D.k ?? 1)); return d; }
driveVeh = function (u, thr, steer, dt) {
  if (u.holdT) { if (u.player || (GAME.t || 0) > u.holdT) u.holdT = 0; else { thr = steer = 0; u.speed *= Math.max(0, 1 - dt * 2.5); if (u.ai) u.ai.stuckT = u.ai.revT = 0; } }
  if (!TRP.pits.length || !trPitAt(u.pos)) return _trDrive(u, thr, steer, dt);
  const w = COL_LOW, v = PIT.veh; COL_LOW = PIT.veh = true; try { return _trDrive(u, thr, steer, dt); } finally { COL_LOW = w; PIT.veh = v; }
};
placeVeh = function (u, dt) { if (!TRP.pits.length || isAir(u) || !trPitAt(u.pos)) return _trPlace(u, dt); const v = PIT.veh; PIT.veh = true; try { return _trPlace(u, dt); } finally { PIT.veh = v; } };
const trDigs = v => v.cls === 'tank' || v.cls === 'ifv' || v.cls === 'apc';
function trDigKey() {
  const v = PL.veh; if (TRP.dig) { TRP.dig = null; HUD.msg(Lx({ ru: 'Окоп брошен', uk: 'Окоп покинуто', en: 'Digging stopped' })); return; }
  if (Math.abs(v.speed) > 0.8) { HUD.msg(Lx({ ru: 'Остановись, чтобы окопаться', uk: 'Зупинись, щоб окопатися', en: 'Stop to dig in' })); return; }
  const no = digCheck('veh', v.pos.x, v.pos.z, v.yaw); if (no) { HUD.msg(tr(no)); return; } TRP.dig = { v, t: 0, s: 0 };
}
function trDigStep(dt) {
  const J = TRP.dig, v = J.v; if (PL.veh !== v || !v.alive) { TRP.dig = null; return; }
  if (Math.abs(v.speed) > 0.8) { TRP.dig = null; HUD.msg(Lx({ ru: 'Окоп брошен: стой на месте', uk: 'Окоп покинуто: стій на місці', en: 'Digging stopped: stand still' })); return; }
  J.t += dt; if ((J.s -= dt) <= 0) {
    J.s = 0.35; const a = rand(-1.6, 1.6), f = v.m.half.z + 0.4, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), p = V3(v.pos.x + fx * f - fz * a, 0, v.pos.z + fz * f + fx * a); p.y = heightAt(p.x, p.z) + 0.15; debris(p, 5, 3, 0.7); if (AU.ctx) burst(AU.master, anow(), 'lowpass', 380, 1, 0.22, 0.25);
    HUD.msg(Lx({ ru: 'Окапываешься… ', uk: 'Окопуєшся… ', en: 'Digging in… ' }) + Math.min(99, Math.floor(J.t / 12 * 100)) + '%');
  }
  if (J.t < 12) return; TRP.dig = null; const no = digCheck('veh', v.pos.x, v.pos.z, v.yaw); if (no) { HUD.msg(tr(no)); return; }
  const D = digBuild(17, v.pos.x, 0, v.pos.z, v.yaw); D.k = 0; TRP.sink = D; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; SMOKE.add(v.pos.x + Math.cos(a) * 3.4, v.pos.y + 0.4, v.pos.z + Math.sin(a) * 3.4, Math.cos(a) * 2, 0.8, Math.sin(a) * 2, ...SUP_DUST); }
  SND.clank(v.pos); HUD.msg(Lx({ ru: 'Окопался: корпус под землёй. Выезд — назад по спуску', uk: 'Окопався: корпус під землею. Виїзд — назад спуском', en: 'Dug in: the hull is below the ground. Drive out backwards, up the ramp' }));
}

// ---- taking an enemy machine: E beside it, standing or moving, and you hang on to its hull; hold E and you clear the hatch ----
const trFoe = v => v.kind === 'veh' && v.alive && !isAir(v) && v.cls !== 'static' && v.side !== PL.side && v.side !== 'none' && !v.player && !v.remote && !v.rplayer && !v.hung && (v.mirror ? netCrewed(v) : v.crew);
const trCapT = v => v.cls === 'tank' ? 6 : v.cls === 'ifv' || v.cls === 'apc' ? 5 : 3;
function trFoeNear() {   // by the distance to the hull itself, a little farther when it rolls past
  const p = PL.body.pos; let best = null, bd = 1e9;
  for (const v of UNITS) {
    if (v.kind !== 'veh' || Math.abs(v.pos.x - p.x) > 12 || Math.abs(v.pos.z - p.z) > 12 || !trFoe(v)) continue;
    const dx = p.x - v.pos.x, dz = p.z - v.pos.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw), h = v.m.half, a = dx * c - dz * s, d = Math.hypot(Math.max(0, Math.abs(a) - h.x), Math.max(0, Math.abs(dx * s + dz * c) - h.z));
    if (d < (Math.abs(v.speed) > 1 ? 3.4 : 2.4) && d < bd && Math.abs(p.y - v.pos.y) < 4) { bd = d; best = { v, sd: a < 0 ? -1 : 1 }; }
  }
  return best;
}
function trWho(v) {   // the crew, when the hatch opens
  const b = COCKPIT.buf.pass, s = b && AU.ctx && spot(v.pos, 3, 120); if (!s) return; const n = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); n.buffer = b; g.gain.value = 1; n.connect(g); g.connect(s.n); sndCount(s.n, n, g); n.start(s.t);
}
function trCapStart(v) { TRP.cap = { v, t: 0, s: 0 }; HUD.msg(Lx({ ru: 'Держи E: открываешь люк…', uk: 'Тримай E: відкриваєш люк…', en: 'Hold E: opening the hatch…' })); }
function trCapKey(code) {   // true: the key is used
  if (code !== 'KeyE' || CH.held) return false;
  if (PL.armor) { if (!trFoe(PL.armor.v)) return false; if (!TRP.cap) trCapStart(PL.armor.v); return true; }
  const q = trFoeNear(), n = q && nearestUse(); if (!q || n && n.kind === 'veh' || PL.swim || PL.chute || PL.bandT > 0) return false;
  mountArmor(q.v); PL.armor.off.x = Math.abs(PL.armor.off.x) * q.sd; trCapStart(q.v); return true;
}
function trCapStep(dt) {
  const J = TRP.cap, v = J.v; if (!PL.armor || PL.armor.v !== v || !PL.body.alive || !trFoe(v)) { TRP.cap = null; return; }
  if (!KEY.KeyE) { TRP.cap = null; HUD.msg(Lx({ ru: 'Ты на вражеской броне. Держи E — захватить, пробел — спрыгнуть', uk: 'Ти на ворожій броні. Тримай E — захопити, пробіл — зістрибнути', en: 'You are on enemy armour. Hold E to take it, Space to jump off' })); return; }
  PL.switchT = Math.max(PL.switchT || 0, 0.2); PL.zoom = false; J.t += dt; if ((J.s -= dt) <= 0) { J.s = 1.1; SND.clank(v.pos); } if (!J.said && J.t > trCapT(v) * 0.4) { J.said = true; trWho(v); }
  if (J.t < trCapT(v)) return; TRP.cap = null;
  if (v.mirror) { NET.ev.push(['cv', v.hid]); HUD.msg(Lx({ ru: 'Люк открыт…', uk: 'Люк відкрито…', en: 'The hatch is open…' })); return; }   // a guest: the machine is the host's, he hands it over
  trCrewOut(v, PL.body); trTake(v, v.speed);
}
function trCrewOut(v, by) {   // the crew is thrown out behind it, the troops inside jump out and fight
  const bx = Math.sin(v.yaw), bz = Math.cos(v.yaw), h = v.m.half; if (v.cargo > 0) unloadTroops(v);
  for (const t of TOW.slice()) if (t.v === v) unhitch(t);
  for (let i = 0; i < 2; i++) { const a = (i ? 1 : -1) * (h.x + 1), m = addMan(v.side, v.pos.x + bx * (h.z * 0.4 + i) + bz * a, v.pos.z + bz * (h.z * 0.4 + i) - bx * a, 'ak', { mode: 'hold' }); m.yaw = v.yaw + i * 2; kill(m, by, 'bullet'); }
  if (MISSION && MISSION.tickets) MISSION.tickets[v.side] -= 1; v.cargo = 0;
}
function trTake(v, sp) {
  PL.armor = null; Object.assign(v.ai, { go: false, halt: false, target: null, pt: null, revT: 0 }); v.evac = false; enterVeh(v); v.speed = sp || 0; PL.proneT = PL.crouchT = false;   // it rolls on at the speed it had
  SND.shot(v.pos, 'ak'); HUD.msg(Lx({ ru: 'Захвачено: ', uk: 'Захоплено: ', en: 'Captured: ' }) + tr('veh_' + v.type)); HUD.radio(Lx({ ru: 'Трофей наш! ', uk: 'Трофей наш! ', en: 'A trophy for us! ' }) + tr('veh_' + v.type));
}
function trCapNet(e, c) {
  if (e[0] === 'cv' && c) {
    const v = netUnit(e[1]), a = netAvatarOf(c); if (!v || v.kind !== 'veh' || !v.alive || v.player || v.remote || !v.crew || v.gone || !a || a.side === v.side || Math.hypot(a.pos.x - v.pos.x, a.pos.z - v.pos.z) > 40) return;
    if (PL.armor && PL.armor.v === v) armorOff(false); if (PL.ride === v) return;
    trCrewOut(v, a); NET.direct.push([c, ['cw', v.type, +v.pos.x.toFixed(2), +v.pos.z.toFixed(2), +v.yaw.toFixed(3), Math.round(v.hp), +v.speed.toFixed(1), v.ammoF | 0]]); v.gone = true;
  } else if (e[0] === 'cw' && !c && VSPEC[e[1]] && [2, 3, 4, 5, 6].every(i => Number.isFinite(e[i])) && PL.body && PL.body.alive && !PL.veh) {
    const u = addVeh(e[1], PL.side, e[2], e[3], e[4]); u.own = true; u.hp = Math.min(u.maxHp, e[5]); u.ammoF = e[7] | 0; trTake(u, e[6]);
  }
}
const _trHud = HUD.update;   // the bar of a held action
HUD.update = function (dt) { _trHud.call(this, dt); const J = TRP.cap; if (J) { $('prog').style.display = 'block'; $('progBar').style.width = Math.min(100, J.t / trCapT(J.v) * 100) + '%'; } };

// ---- the keys ----
const _trKey = playerKey;
playerKey = function (code) {
  const V = GAME.state === 'play' && PL.body && PL.body.alive && !PL.ride ? PL.veh : null;
  if (V && V.alive) {
    if (code === 'KeyO' && V.S.seats) { trCallKey(); return; }
    if (code === 'KeyH' && TRH[V.type]) { if (!V.S.hold || !cgKey(V)) trHook(); return; }
    if (code === 'KeyZ' && trDigs(V)) { trDigKey(); return; }
  }
  else if (GAME.state === 'play' && PL.body && PL.body.alive && !PL.ride && !PL.veh && trCapKey(code)) return;
  return _trKey(code);
};
// a pallet is not a thing to sit in
const _trUse = nearestUse;
nearestUse = function () { const L = []; for (const u of UNITS) if (u.S && u.S.load && !u.mirror) { L.push(u); u.mirror = true; } try { return _trUse(); } finally { for (const u of L) u.mirror = false; } };
const _trPrompt = supPrompt;
supPrompt = function (p) {
  const V = PL.veh; let r = _trPrompt(p);
  if (V !== TRP.pV) { TRP.pV = V; TRP.pT = GAME.t || 0; }
  if (V && CFG.hints !== 'off' && (GAME.t || 0) - TRP.pT > 12 && !liftOn(V)) r = LZ.inside ? 'X — ' + tr('dropHere') : r !== p ? r.slice(0, r.length - p.length).replace(/ · $/, '') : '';   // the long list of keys goes away after a while: the side panel has the ones that matter
  if (V && TRH[V.type]) { const S = V.sling, q = S ? null : trBelow(V); return S ? '' : q && q.ok ? 'H — ' + Lx({ ru: 'зацепить: ', uk: 'зачепити: ', en: 'hook: ' }) + tr('veh_' + q.v.type) + (r && ' · ' + r) : r; }
  if (!V && !PL.ride && !CH.held && PL.body && PL.body.alive) {   // an enemy machine within reach
    const q = PL.armor ? trFoe(PL.armor.v) && { v: PL.armor.v } : trFoeNear(), hold = q && 'E ' + tr('hold') + ' — ' + Lx({ ru: 'захватить: ', uk: 'захопити: ', en: 'capture: ' }) + tr('veh_' + q.v.type);
    if (q) return PL.armor ? hold + ' · ' + Lx({ ru: 'пробел — спрыгнуть', uk: 'пробіл — зістрибнути', en: 'Space — jump off' }) : hold;
  }
  if (!V && !PL.ride && !PL.armor && !CH.held) { const u = supNear(); if (u && u.S.load) return tr('veh_' + u.type) + ': F — ' + tr(u.S.sup === 'food' ? 'supFood' : 'supAmmo') + ' (' + Math.ceil(u.stock ?? SUP_STOCK) + ')'; }
  return r;
};

// ---- the hints ----
const trBox = document.createElement('div'); trBox.id = 'hints';
trBox.style.cssText = 'position:absolute;left:24px;top:31%;width:270px;display:none;padding:8px 12px;background:rgba(20,17,12,.42);border-left:3px solid #c7a65a;color:#e9e1c8;font-size:13.5px;line-height:1.42;pointer-events:none'; $('hud').appendChild(trBox);
function trHints() {
  const V = PL.veh, B = PL.body, L = [], add = (k, ru, uk, en) => { if (L.length < 7) L.push([k, Lx({ ru, uk, en })]); };
  if (PL.ride) { add('E', 'открыть дверь, потом прыгнуть', 'відчинити двері, потім стрибнути', 'open the door, then jump'); add('ЛКМ', 'стрелять из двери', 'стріляти з дверей', 'fire from the door'); add('V', 'другой вид', 'інший вид', 'another view'); return L; }
  const F = CH.held ? null : PL.armor ? trFoe(PL.armor.v) && PL.armor : trFoeNear();
  if (F) add('E', `держи: захватить ${tr('veh_' + F.v.type)}. Можно на ходу`, `тримай: захопити ${tr('veh_' + F.v.type)}. Можна на ходу`, `hold: capture the ${tr('veh_' + F.v.type)}, even on the move`);
  if (PL.armor) { if (F) add(Lx({ ru: 'Пробел', uk: 'Пробіл', en: 'Space' }), 'спрыгнуть', 'зістрибнути', 'jump off'); else add('E', 'спрыгнуть с брони', 'зістрибнути з броні', 'jump off the armour'); add('ЛКМ', 'стрелять на ходу', 'стріляти на ходу', 'fire on the move'); return L; }
  if (V) {
    const seats = V.S.seats || 0, low = trLow(V), n = V.cargo || 0, run = seats ? UNITS.filter(m => m.brd && m.brd.v === V).length : 0;
    if (TRH[V.type]) {
      const S = V.sling, q = S ? null : trBelow(V);
      const cg = V.S.hold && !S && cgLow(V), cb = cg && cgBehind(V), cl = V.S.hold ? cgIn(V) : [];
      if (cb && cgFit(V, cb) && cgRoom(V) >= cgLen(cb)) add('H', `загрузить внутрь: ${tr('veh_' + cb.type)}`, `завантажити всередину: ${tr('veh_' + cb.type)}`, `load into the hold: ${tr('veh_' + cb.type)}`);
      else if (cg && cl.length) add('H', `выгрузить: ${tr('veh_' + cl[cl.length - 1].v.type)}`, `вивантажити: ${tr('veh_' + cl[cl.length - 1].v.type)}`, `unload: ${tr('veh_' + cl[cl.length - 1].v.type)}`);
      else if (cg) add('H', 'погрузка: поставь технику за трапом', 'завантаження: постав техніку за трапом', 'loading: put a vehicle behind the ramp');
      else if (S && S.foe) add('H', 'скинуть врага. Выше 2,5 м его машина разобьётся', 'скинути ворога. Вище 2,5 м його машина розіб’ється', 'drop the enemy. From over 2.5 m the machine is wrecked');
      else if (S) add('H', `поставить груз (${tr('veh_' + S.v.type)}). Сначала опустись: выше 2,5 м он разобьётся`, `поставити вантаж (${tr('veh_' + S.v.type)}). Спершу опустись: вище 2,5 м він розіб’ється`, `set the load down (${tr('veh_' + S.v.type)}). Come low first: from over 2.5 m it breaks`);
      else if (q && q.ok) add('H', `зацепить: ${tr('veh_' + q.v.type)}`, `зачепити: ${tr('veh_' + q.v.type)}`, `hook: ${tr('veh_' + q.v.type)}`);
      else if (q) add('H', `груз рядом: ${tr('veh_' + q.v.type)}, ${Math.round(q.d)} м. Зависни над ним`, `вантаж поруч: ${tr('veh_' + q.v.type)}, ${Math.round(q.d)} м. Зависни над ним`, `a load is near: ${tr('veh_' + q.v.type)}, ${Math.round(q.d)} m. Hover over it`);
      else add('H', 'трос: зависни и цепляй танк, БМП, пушку, пустой вертолёт, паллету с едой или патронами', 'трос: зависни й чіпляй танк, БМП, гармату, порожній вертоліт, палету з їжею або набоями', 'sling: hover and hook a tank, an IFV, a gun, an empty helicopter, a pallet of food or ammunition');
    }
    if (seats) {
      if (run) add('O', `отменить посадку (бегут ${run})`, `скасувати посадку (біжать ${run})`, `call the boarding off (${run} running)`);
      else if (n < seats) add('O', low ? `позвать ближайших бойцов (${n} из ${seats})` : `сядь и позови бойцов (${n} из ${seats})`, low ? `покликати найближчих бійців (${n} із ${seats})` : `сядь і поклич бійців (${n} із ${seats})`, low ? `call the nearest soldiers (${n} of ${seats})` : `land and call soldiers in (${n} of ${seats})`);
      if (n) add('X', low ? 'высадить десант' : 'десант с парашютами (выше 60 м)', low ? 'висадити десант' : 'десант із парашутами (вище 60 м)', low ? 'let the soldiers out' : 'soldiers jump with parachutes (over 60 m)');
    }
    if (!isAir(V)) {
      if (V.pm && pmNext(V.pm)) add('T', 'чинить: ' + pmName(V, pmNext(V.pm)), 'лагодити: ' + pmName(V, pmNext(V.pm)), 'repair: ' + pmName(V, pmNext(V.pm)));
      if (moCan(V)) add('R', V.off ? 'завести мотор' : 'заглушить мотор', V.off ? 'завести мотор' : 'заглушити мотор', V.off ? 'start the engine' : 'stop the engine');
      if (trDigs(V)) { if (TRP.dig) add('Z', 'бросить окоп', 'покинути окоп', 'stop digging'); else if (!trPitAt(V.pos)) add('Z', 'окопаться: корпус уйдёт под землю', 'окопатися: корпус сховається під землю', 'dig in: the hull goes below the ground'); else add('S', 'выехать из окопа назад по спуску', 'виїхати з окопу назад спуском', 'back out of the pit up the ramp'); }
      if (tkIs(V)) { const q = Lx(TK_TX.hint) + tkName(V, tkOf(V).k).toLowerCase(); add('1–' + tkL(V).length, q, q, q); }
      if (V.S.fiber) add('G', `ракета по проводу (${V.ammoF})`, `ракета по дроту (${V.ammoF})`, `wire-guided missile (${V.ammoF})`);
      if (V.S.arc) add('A D', 'пушка ходит на 15°, дальше целься корпусом', 'гармата ходить на 15°, далі цілься корпусом', 'the gun swings 15°, beyond that aim with the hull');
      if (V.S.how) add('M', 'карта: навесной огонь до 7,5 км', 'карта: навісний вогонь до 7,5 км', 'map: fire in an arc up to 7.5 km'); else if (V.S.arty && V.S.arty.cruise) add('M', 'карта: куда послать ракету, до 15 км', 'карта: куди послати ракету, до 15 км', 'map: where to send the missile, up to 15 km'); else if (V.S.tos) add('ЛКМ', 'держи: ракеты летят по прицелу, 400–3600 м; стоишь — экипаж заряжает', 'тримай: ракети летять по прицілу, 400–3600 м; стоїш — екіпаж заряджає', 'hold: rockets go where you aim, 400–3600 m; the crew loads while you stand'); else if (V.S.arty) add('M', 'карта: куда бить залпом', 'карта: куди бити залпом', 'map: where to fire the salvo');
      if (V.cls !== 'static') add('I', 'вертолёт перенесёт твою машину', 'вертоліт перенесе твою машину', 'a helicopter carries your machine');
      if (canTow(V)) add('H', towOf(V) ? 'отцепить пушку' : 'прицепить пушку рядом', towOf(V) ? 'відчепити гармату' : 'причепити гармату поруч', towOf(V) ? 'unhitch the gun' : 'hitch a gun near by');
      if (V.S.gun) add('ПКМ', 'прицел', 'приціл', 'gun sight');
    } else {
      if (V.cls === 'plane') { if (V.onGear) add('W', 'газ, на 250 км/ч тяни вверх', 'газ, на 250 км/год тягни вгору', 'throttle, pull up at 250 km/h'); else { add('L', 'шасси', 'шасі', 'landing gear'); add('Z', 'тормозные щитки', 'гальмівні щитки', 'air brakes'); } }
      else add(Lx({ ru: 'Пробел/Ctrl', uk: 'Пробіл/Ctrl', en: 'Space/Ctrl' }), 'выше и ниже', 'вище й нижче', 'up and down');
      if (V.S.gun || V.S.rockets || V.S.bombs || V.ammoB || V.ammoA) add('1–5', 'оружие, ЛКМ — огонь', 'зброя, ЛКМ — вогонь', 'weapons, LMB — fire'); add('F', `ловушки от ракет (${PL.flares})`, `пастки від ракет (${PL.flares})`, `flares against missiles (${PL.flares})`); if (!V.onGear && !low) add('J', 'катапульта', 'катапульта', 'eject');
    }
    add('E', 'выйти', 'вийти', 'get out'); return L;
  }
  if (CH.held) { add('E', 'поставить сундук', 'поставити скриню', 'set the chest down'); return L; }
  const n = nearestUse(), s = supNear();
  if (s) add('F', s.S.sup === 'food' ? 'взять сухпай' : s.S.sup === 'ammo' ? 'пополнить патроны и гранаты' : 'взять тёплые вещи', s.S.sup === 'food' ? 'взяти сухпай' : s.S.sup === 'ammo' ? 'поповнити набої й гранати' : 'взяти теплі речі', s.S.sup === 'food' ? 'take a ration' : s.S.sup === 'ammo' ? 'fill up ammunition and grenades' : 'take warm things');
  if (s && s.S.load) add('Ми-8', 'эту паллету можно увезти на тросе (H над ней)', 'цю палету можна відвезти на тросі (H над нею)', 'this pallet can be flown away on the sling (H above it)');
  if (n && n.kind === 'veh') { add('E', 'сесть: ' + tr('veh_' + n.u.type), 'сісти: ' + tr('veh_' + n.u.type), 'get in: ' + tr('veh_' + n.u.type)); if (n.u.S.seats) add('O', 'за рулём: позвать бойцов в десант', 'за кермом: покликати бійців у десант', 'at the wheel: call soldiers aboard'); if (TRH[n.u.type]) add('H', 'в воздухе: зацепить груз на трос', 'у повітрі: зачепити вантаж на трос', 'in the air: hook a load on the sling'); }
  if (PL.w === 'shovel') {
    const r = digRoomOf(B.pos); add(Lx({ ru: 'ЛКМ', uk: 'ЛКМ', en: 'LMB' }), 'держи и копай: ' + tr('dm_' + (r ? DIG.sub : DIG.mode)), 'тримай і копай: ' + tr('dm_' + (r ? DIG.sub : DIG.mode)), 'hold to dig: ' + tr('dm_' + (r ? DIG.sub : DIG.mode)));
    add('R', 'что копать: ' + (r ? 'комната, коридор, спуск, выход' : 'окоп, блиндаж, бруствер, бассейн, окоп и блиндаж для техники' + (PL.beds > 0 ? ', медкровать' : '')), 'що копати: ' + (r ? 'кімната, коридор, спуск, вихід' : 'окоп, бліндаж, бруствер, басейн, окоп і бліндаж для техніки'), 'what to dig: ' + (r ? 'room, corridor, way down, way out' : 'trench, dugout, parapet, pool, pit and shelter for a vehicle')); return L;
  }
  { const q = wdHint(); if (q) add('H', q, q, q); }
  if (PL.food > 0 && PL.hunger < 60) add('9', 'съесть сухпай', 'з’їсти сухпай', 'eat a ration');
  const W = PL.weapons[PL.w]; if (W && PL.w === 'pri' && W.mag < 8 && W.res > 0) add('R', 'перезарядить', 'перезарядити', 'reload');
  if (MISSION && !(n && n.kind === 'veh')) {
    if (afOn()) add('0', PL.mask ? 'снять противогаз' : 'надеть противогаз', PL.mask ? 'зняти протигаз' : 'вдягнути протигаз', PL.mask ? 'take the gas mask off' : 'put the gas mask on'); else { add('Y', 'снабжение: еда, патроны, пушка вертолётом', 'постачання: їжа, набої, гармата вертольотом', 'supplies: food, ammunition, a gun by helicopter'); add('U / I', 'вызвать машину / вертолёт', 'викликати машину / вертоліт', 'call a car / a helicopter'); add('O', 'вызвать отряд', 'викликати загін', 'call a squad'); add('B / N', 'авиация / бомбы по цели', 'авіація / бомби по цілі', 'air strike / bombs on the target'); }
    const i = WSLOT.indexOf('shovel'); if (i >= 0) add(String(i + 1), 'лопата: окопы, блиндаж, яма для машины', 'лопата: окопи, бліндаж, яма для машини', 'shovel: trenches, a dugout, a pit for a vehicle');
  }
  return L;
}
const TR_KEY = { 'ЛКМ': 'LMB', 'ПКМ': 'RMB', 'Ми-8': 'Mi-8' };
const trRope = document.createElement('div'); trRope.id = 'rope';   // always there while something hangs on the hook, with the hints off too
trRope.style.cssText = 'position:absolute;left:50%;bottom:21%;transform:translateX(-50%);display:none;padding:7px 16px;background:rgba(20,17,12,.6);border:1px solid #c7a65a;color:#f3ecd6;font-size:18px;white-space:nowrap;pointer-events:none'; $('hud').appendChild(trRope);
function trRopeDraw() {
  const V = PL.veh, S = GAME.state === 'play' && V && V.alive && TRH[V.type] && V.sling; let h = '';
  if (S && !S.off && !S.fall) { const a = Math.max(0, S.v.pos.y - heightAt(S.v.pos.x, S.v.pos.z)), low = a < 2.5; h = `<b style="color:#f2c94c">[H]</b> ${low ? Lx({ ru: 'ОТЦЕПИТЬ', uk: 'ВІДЧЕПИТИ', en: 'RELEASE' }) : Lx({ ru: 'СКИНУТЬ', uk: 'СКИНУТИ', en: 'DROP' })}: ${tr('veh_' + S.v.type)} · ${Math.round(a)} ${tr('u_m')}`; }
  if (h !== TRP.rope) { TRP.rope = h; trRope.innerHTML = h; trRope.style.display = h ? 'block' : 'none'; }
}
function trHintsDraw() {
  trRopeDraw();
  const B = PL.body, on = CFG.hints !== 'off' && GAME.state === 'play' && B && B.alive && !PL.evacMap && !PL.callMap && !PL.artyMap && !KEY.KeyM && !(PL.fiber && PROJ.includes(PL.fiber)) && !(PL.introT > 0);
  let h = ''; if (on) { const L = trHints(); h = L.map(([k, t]) => `<div><b style="color:#f2c94c">${GAME.lang === 'en' ? TR_KEY[k] || k : k}</b> — ${t}</div>`).join(''); }
  if (h !== TRP.last) { TRP.last = h; trBox.innerHTML = h; trBox.style.display = h ? 'block' : 'none'; }
}
{
  const o = document.createElement('div'); o.className = 'opt'; o.innerHTML = '<label data-t="hintsL"></label><div class="row" id="sHint"><button data-v="on" data-t="hOn"></button><button data-v="off" data-t="hOff"></button></div>'; $('mSet').insertBefore(o, $('sBack'));
  const show_ = () => { for (const b of $('sHint').children) b.classList.toggle('on', b.dataset.v === (CFG.hints || 'on')); }, _set = settingsMenu;
  for (const b of $('sHint').children) b.onclick = () => { CFG.hints = b.dataset.v; saveCfg(); show_(); }; settingsMenu = function (f) { _set(f); show_(); }; i18n();
}
const _trMis = updateMission;
updateMission = function (dt) {
  if (TRP.m !== MISSION) trStart(); _trMis(dt); if (TRP.dig) trDigStep(dt); if (TRP.cap) trCapStep(dt);
  if (TRP.sink) { const D = TRP.sink; if ((D.k += dt * 0.8) >= 1) { D.k = 1; TRP.sink = null; } }
  if ((TRP.t -= dt) <= 0) { TRP.t = 1; if (TRP.slots.length) trSlots(); }
  if ((TRP.hT -= dt) <= 0) { TRP.hT = 0.25; trHintsDraw(); }
};

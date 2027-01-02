'use strict';
// ======================= UNITS =======================
// Every soldier, vehicle, gun and aircraft is a unit: side, health, armour class, a model, and AI or the player.
const UNITS = [];
let UID = 1;
// multiplayer state (js/mp.js): q > 0 while blasts come from shots that the other side replays itself
const MP = { on: false, host: false, client: false, q: 0, replay: false, applying: false };
const VSPEC = {
  // cls, armour (0 soft .. 3 tank), hp, crew seat height, gun
  t62: { cls: 'tank', arm: 3, hp: 900, build: buildT62, gun: 'shell115', mg: true, maxV: 12, acc: 3.2, turn: 0.55, tr: 0.8 },
  bmp: { seats: 7, cls: 'ifv', arm: 2, hp: 520, build: buildBMP, gun: 'he73', mg: true, fiber: 4, maxV: 15, acc: 4, turn: 0.7, tr: 1.2 },
  btr: { seats: 8, cls: 'apc', arm: 2, hp: 420, build: buildBTR, gun: 'kpvt', mg: false, maxV: 17, acc: 4, turn: 0.55, tr: 1.4 },
  zil: { cls: 'truck', arm: 0, hp: 180, build: () => buildZIL('cargo'), maxV: 14, acc: 3, turn: 0.5 },
  fuel: { cls: 'truck', arm: 0, hp: 120, build: () => buildZIL('fuel'), maxV: 13, acc: 3, turn: 0.5, boom: 6 },
  uaz: { cls: 'car', arm: 0, hp: 110, build: buildUAZ, maxV: 22, acc: 6, turn: 0.9 },
  mi24: { cls: 'heli', arm: 1, hp: 600, build: buildMi24, gun: 'yakb', rockets: 64, maxV: 60 },
  mi8: { cls: 'heli', arm: 0, hp: 420, build: buildMi8, rockets: 32, maxV: 55, seats: 10 },
  su25: { cls: 'plane', arm: 1, hp: 500, build: buildSu25, gun: 'gsh30', rockets: 40, bombs: 4, aam: 2, vmax: 271, maxV: 260, ptr: 0.95 },
  tu22: { cls: 'plane', arm: 1, hp: 1600, build: buildTu22, bombs: 24, mach: 1, vmax: 639, maxV: 330, ptr: 0.4, high: true },
  f4: { cls: 'plane', arm: 1, hp: 420, build: buildF4, gun: 'gsh23', rockets: 24, bombs: 6, aam: 4, mach: 1, vmax: 658, maxV: 400, ptr: 0.8, fighter: true },
  b52: { cls: 'plane', arm: 1, hp: 2200, build: buildB52, bombs: 40, vmax: 291, maxV: 230, ptr: 0.3, high: true },
  c130: { cls: 'plane', arm: 1, hp: 1400, build: buildC130, bombs: 16, vmax: 186, maxV: 165, ptr: 0.4, seats: 30, transport: true },
  ah1: { cls: 'heli', arm: 1, hp: 520, build: buildAH1, gun: 'yakb', rockets: 38, maxV: 62 },
  uh1: { cls: 'heli', arm: 0, hp: 360, build: buildUH1, rockets: 14, maxV: 55, seats: 8 },
  il76: { cls: 'plane', arm: 1, hp: 1900, build: () => buildJetLifter(false), bombs: 24, vmax: 236, maxV: 215, ptr: 0.35, seats: 40, transport: true },
  c141: { cls: 'plane', arm: 1, hp: 1900, build: () => buildJetLifter(true), bombs: 24, vmax: 253, maxV: 220, ptr: 0.35, seats: 40, transport: true },
  an12: { cls: 'plane', arm: 1, hp: 1400, build: buildAn12, bombs: 16, vmax: 216, maxV: 170, ptr: 0.4, seats: 30, transport: true },
  mig15: { cls: 'plane', arm: 0, hp: 300, build: buildMiG15, gun: 'gsh30', rockets: 8, bombs: 2, aam: 0, vmax: 299, maxV: 270, ptr: 1.05, fighter: true },
  f86: { cls: 'plane', arm: 0, hp: 300, build: buildF86, gun: 'hmg', rockets: 8, bombs: 2, aam: 2, vmax: 307, maxV: 275, ptr: 1.05, fighter: true },
  mig21: { cls: 'plane', arm: 0, hp: 320, build: buildMiG21, gun: 'gsh23', rockets: 16, bombs: 2, aam: 4, mach: 1, vmax: 604, maxV: 400, ptr: 0.85, fighter: true },
  mig23: { cls: 'plane', arm: 0, hp: 380, build: buildMiG23, gun: 'gsh23', rockets: 16, bombs: 2, aam: 4, vmax: 694, maxV: 420, ptr: 0.8, fighter: true, mach: 1 },
  mig25: { cls: 'plane', arm: 1, hp: 520, build: buildMiG25, gun: 'gsh23', rockets: 0, bombs: 2, aam: 4, vmax: 833, maxV: 460, ptr: 0.55, fighter: true, mach: 1 },
  f14: { cls: 'plane', arm: 1, hp: 540, build: buildF14, gun: 'gsh23', rockets: 0, bombs: 2, aam: 6, vmax: 690, maxV: 440, ptr: 0.8, fighter: true, mach: 1 },
  dshk: { cls: 'static', arm: 0, hp: 160, build: buildDShK, gun: 'hmg', tr: 2.5 },
  zu23: { cls: 'static', arm: 0, hp: 240, build: buildZU23, gun: 'zu', tr: 2.2, aa: true },
  m60: { cls: 'tank', arm: 3, hp: 950, build: buildM60, gun: 'shell115', mg: true, maxV: 13, acc: 3.3, turn: 0.55, tr: 0.85 },
  m113: { seats: 8, cls: 'apc', arm: 2, hp: 400, build: buildM113, gun: 'hmg', mg: false, maxV: 17, acc: 4.2, turn: 0.7, tr: 1.6 },
  tech: { cls: 'car', arm: 0, hp: 130, build: buildTech, gun: 'hmg', maxV: 21, acc: 5.5, turn: 0.85, tr: 2.2 },
  jeep: { cls: 'car', arm: 0, hp: 100, build: buildJeep, maxV: 24, acc: 6, turn: 0.95 },
  m2: { cls: 'static', arm: 0, hp: 160, build: buildM2, gun: 'hmg', tr: 2.5 },
  vulcan: { cls: 'static', arm: 0, hp: 240, build: buildVulcan, gun: 'zu', tr: 2.4, aa: true },
  grad: { cls: 'truck', arm: 0, hp: 220, build: buildGrad, gun: 'arty', arty: { p: 'r122', n: 40, rate: 0.13, reload: 40, range: 3600, spread: 40, tof: 260 }, maxV: 15, acc: 3, turn: 0.5, tr: 0.8 },
  mlrs: { cls: 'ifv', arm: 1, hp: 420, build: buildMLRS, gun: 'arty', arty: { p: 'r227', n: 12, rate: 0.45, reload: 45, range: 4000, spread: 30, tof: 300 }, maxV: 14, acc: 3.5, turn: 0.6, tr: 0.7 },
  podnos: { cls: 'static', arm: 0, hp: 90, build: () => buildMortar(false), gun: 'arty', arty: { p: 'mortar', n: 1, rate: 0, reload: 2.6, range: 2000, spread: 12, high: 1 }, tr: 1.5 },
  m29: { cls: 'static', arm: 0, hp: 90, build: () => buildMortar(true), gun: 'arty', arty: { p: 'mortar', n: 1, rate: 0, reload: 2.6, range: 2000, spread: 12, high: 1 }, tr: 1.5 },
  depot: { cls: 'static', arm: 2, hp: 400, build: buildDepot, boom: 8 },
};
function addMan(side, x, z, weapon = 'ak', ai = {}, look = undefined) {
  const m = buildSoldier(side, weapon, look || (typeof aiLook === 'function' ? aiLook(side, weapon) : {})); scene.add(m.root);
  const u = { id: UID++, kind: 'man', side, weapon, hp: 100, maxHp: 100, alive: true, pos: V3(x, heightAt(x, z), z), yaw: ai.yaw ?? rand(-3, 3), pitch: 0, vel: V3(), crouch: false, m, root: m.root,
    ai: Object.assign({ mode: 'hold', home: V3(x, 0, z), t: rand(0, 0.5), cool: rand(0.5, 2), burst: 0, react: 0, rpgT: 0, ammo: weapon === 'rpg' ? 4 : weapon === 'stinger' ? 3 : 999 }, ai) };
  UNITS.push(u); return u;
}
function addVeh(type, side, x, z, yaw = 0, extra = {}) {
  const S = VSPEC[type], m = S.build(); scene.add(m.root);
  const u = Object.assign({ id: UID++, kind: 'veh', type, side, cls: S.cls, arm: S.arm, hp: S.hp, maxHp: S.hp, alive: true, S, m, root: m.root,
    pos: V3(x, heightAt(x, z), z), yaw, pitch: 0, roll: 0, speed: 0, vel: V3(), tYaw: 0, gPitch: 0, reload: 0, mgT: 0, crew: true, ai: { t: rand(0, 1), cool: rand(1, 3) } }, extra);
  if (S.cls === 'heli' || S.cls === 'plane') { u.alt = extra.alt ?? 80; u.pos.y = heightAt(x, z) + u.alt; u.rot = 0; u.ammoR = S.rockets || 0; u.ammoB = S.bombs || 0; u.ammoA = S.aam || 0; u.ammoM = S.rad || 0; u.radK = S.radK; u.ammoG = 0; u.ammoC = 0; u.bombK = 'bomb'; }
  u.voice = null; u.ammoF = S.fiber || 0;
  UNITS.push(u); placeVeh(u, 0); return u;
}
// stand a ground vehicle on the slope under it
function placeVeh(u, dt) {
  const r = u.root;
  if (u.cls === 'heli' || u.cls === 'plane') { r.position.copy(u.pos); r.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ'); return; }
  if (u.cls === 'static') { u.pos.y = heightAt(u.pos.x, u.pos.z); r.position.copy(u.pos); r.rotation.y = u.yaw; return; }
  const h = u.m.half, fx = -Math.sin(u.yaw), fz = -Math.cos(u.yaw), rx = -fz, rz = fx;
  const hf = heightAt(u.pos.x + fx * h.z * 0.8, u.pos.z + fz * h.z * 0.8), hb = heightAt(u.pos.x - fx * h.z * 0.8, u.pos.z - fz * h.z * 0.8);
  const hr = heightAt(u.pos.x + rx * h.x * 0.8, u.pos.z + rz * h.x * 0.8), hl = heightAt(u.pos.x - rx * h.x * 0.8, u.pos.z - rz * h.x * 0.8);
  const tp = Math.atan2(hf - hb, h.z * 1.6), tr = Math.atan2(hr - hl, h.x * 1.6), k = dt ? Math.min(1, dt * 8) : 1;
  u.pitch = lerp(u.pitch, tp, k); u.roll = lerp(u.roll, tr, k);   // the higher side lifts its side of the hull
  u.pos.y = Math.max((hf + hb + hr + hl) / 4, heightAt(u.pos.x, u.pos.z));
  r.position.copy(u.pos); r.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ');
}
const enemyOf = (a, b) => a.side !== b.side && b.side !== 'none';
const isAir = u => u.cls === 'heli' || u.cls === 'plane';
// (its own scratch vector: with the shared _v3 as `out` a vehicle's centre came out near the middle of the map, and no
// AI could see any vehicle)
const _ucO = V3();
const unitCenter = (u, out = V3()) => u.kind === 'man' ? out.set(u.pos.x, u.pos.y + (u.prone ? 0.25 : u.crouch ? 0.7 : 1.1), u.pos.z) : out.copy(u.pos).add(_ucO.set(0, u.m.cy, 0).applyEuler(u.root.rotation));
const unitEye = (u, out = V3()) => u.kind === 'man' ? out.set(u.pos.x, u.pos.y + (u.prone ? 0.38 : u.crouch ? 1.05 : 1.6), u.pos.z) : u.m.eye ? u.root.localToWorld(out.copy(u.m.eye)) : unitCenter(u, out);

// ======================= RAYCAST =======================
const _inv = new THREE.Matrix4(), _ro = V3(), _rd = V3(), _rv = V3();   // own scratch vectors: callers pass _v1 as the direction
function rayUnits(o, d, maxD, ignore) {
  let best = maxD, hit = null, part = 'body';
  for (const u of UNITS) {
    if (u === ignore || (ignore && ignore.inVeh === u) || u.ghost) continue;
    if (u.kind === 'man') {
      if (!u.alive || u.inVeh) continue;
      // capsule from the feet to the top of the head
      const top = u.prone ? 0.5 : u.crouch ? 1.25 : 1.8, ax = u.pos.x, az = u.pos.z;
      const wx = o.x - ax, wz = o.z - az, a = d.x * d.x + d.z * d.z, b = wx * d.x + wz * d.z, c = wx * wx + wz * wz - 0.09;
      if (a < 1e-9) continue;
      if (PIN.b && b < 0 && -b / a <= best + 2.5) { const q = c + 0.09 - b * b / a, h = o.y - d.y * b / a - u.pos.y; if (q < PIN.R * PIN.R && h > -0.8 && h < 2.7) pinNear(u, Math.sqrt(Math.max(0, q))); }   // it cracks past him (pinned.js)
      const disc = b * b - a * c; if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / a; if (t < 0 || t > best) continue;
      const y = o.y + d.y * t - u.pos.y; if (y < 0 || y > top) continue;
      best = t; hit = u; part = y > top - 0.27 ? 'head' : 'body';
    } else {
      if (!u.alive && u.cls !== 'tank' && u.cls !== 'ifv' && u.cls !== 'apc') continue;
      const R = Math.max(u.m.half.x, u.m.half.y, u.m.half.z) * 1.5;
      _rv.copy(u.pos).sub(o); const along = _rv.dot(d); if (along < -R || along > best + R) continue;
      if (_rv.lengthSq() - along * along > R * R) continue;
      u.root.updateMatrixWorld(); _inv.copy(u.root.matrixWorld).invert();
      _ro.copy(o).applyMatrix4(_inv); _rd.copy(d).transformDirection(_inv);
      const h = u.m.half, cy = u.m.cy;
      let t0 = 0, t1 = best;
      for (const [oo, dd, lo, hi] of [[_ro.x, _rd.x, -h.x, h.x], [_ro.y, _rd.y, cy - h.y, cy + h.y], [_ro.z, _rd.z, -h.z, h.z]]) {
        if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) { t0 = 1e9; break; } continue; }
        let a = (lo - oo) / dd, c = (hi - oo) / dd; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < best) { best = t0; hit = u; part = 'body'; }
    }
  }
  return hit ? { t: best, u: hit, part } : null;
}
// what a ray hits first: a unit, a building or the ground
function castRay(o, d, maxD, ignore) {
  const g = rayGround(o, d, maxD), gt = g < 0 ? maxD : g;
  const b = rayBld(o, d, gt), bt = b ? b.t : gt;
  const u = rayUnits(o, d, bt, ignore);
  if (u) return { t: u.t, u: u.u, part: u.part, type: 'unit' };
  if (b) return { t: b.t, type: 'bld' };
  if (g >= 0) return { t: g, type: 'ground' };
  return null;
}

// ======================= DAMAGE =======================
// how much of each kind of hit gets through each armour class
const ARMF = { mine: [3, 1, 0.25, 0.35], bullet: [0.55, 0.12, 0, 0], hmg: [1, 0.6, 0.3, 0.02], blast: [1, 1, 0.55, 0.3], heat: [1.2, 1.2, 1.25, 0.9], ap: [1.5, 1.5, 1.4, 1.1] };
let onKill = () => {}, onPlayerHurt = () => {};
function damage(u, amount, kind, from, part = 'body', dir = null) {
  const at = u.hitAt; u.hitAt = null;   // where it was hit (set by the caller), for an aircraft's damage by part
  if (!u.alive || u.god) return;
  let dmg = amount;
  if (u.kind === 'man') { if (part === 'head') dmg *= 2.6; if (kind === 'blast' || kind === 'heat') dmg *= 1; }
  else dmg *= ARMF[kind] ? ARMF[kind][u.arm] : 1;
  if (dmg <= 0) return;
  u.hp -= dmg; u.lastHit = from; u.hitT = 0;
  if (u.ai) { u.ai.alert = 3; if (from && from.alive !== undefined && !u.ai.target && enemyOf(u, from)) {   // hit: he knows the side it came from, but shoots only at what he sees
    if (losClear(unitEye(u, V3()), unitCenter(from, V3()))) u.ai.target = from; else if (u.kind === 'man' && !u.inVeh) u.yaw = angLerp(u.yaw, Math.atan2(-(from.pos.x - u.pos.x), -(from.pos.z - u.pos.z)) + rand(-0.5, 0.5), 0.6);
  } }
  if (u.isPlayer || u.player) onPlayerHurt(dmg, dir, from);
  if (u.hp <= 0) kill(u, from, kind);
  else if (at && isAir(u)) partHit(u, dmg, from, at);
}
// ---- aircraft damage by part, as in War Thunder: each wing, the tail and the engine take their own hits ----
// A wing loses its tip first (the aircraft rolls towards it and needs more speed to fly), then the whole wing;
// a hit engine catches fire and loses power; a shot-through tail goes soft and then comes off.
// what belongs to a wing: a swept one reaches back beside the tail
function airWing(h, x, z) { const a = Math.abs(x); return a > Math.max(0.9, h.x * 0.13) && (z < h.z * 0.55 || a > h.x * 0.62); }
function partHit(u, dmg, from, at) {
  const D = u.dmg || (u.dmg = { wl: 0, wr: 0, tail: 0, eng: 0, tipL: 0, tipR: 0, fire: 0, engOut: 0, tailSoft: 0 });
  u.root.updateMatrixWorld(true);
  const p = u.root.worldToLocal(V3().copy(at)), h = u.m.half, plane = u.cls === 'plane', H = u.maxHp, me = u.player || u.isPlayer;
  let part;
  if (plane && airWing(h, p.x, p.z)) part = p.x < 0 ? 'wl' : 'wr';
  else if (p.z > h.z * (plane ? 0.58 : 0.3)) part = 'tail';
  else part = Math.random() < (plane ? 0.4 : 0.3) ? 'eng' : null;
  if (!part) return;
  D[part] += dmg;
  if (part === 'wl' || part === 'wr') {
    const s = part === 'wl' ? -1 : 1, tip = s < 0 ? 'tipL' : 'tipR';
    if (D[part] > H * 0.4) { if (me) HUD.msg(tr('wingLost')); u.shotWing = true; kill(u, from, s < 0 ? 'wingL' : 'wingR'); return; }
    if (D[part] > H * 0.18 && !D[tip]) {
      D[tip] = 1; const w = tearOff(u, q => q.x * s > h.x * 0.55 && airWing(h, q.x, q.z), 5); if (!w) D[tip] = 0.5;   // a model with no outer wing to lose still flies worse
      explosionFx(u.root.localToWorld(V3(s * h.x * 0.6, u.m.cy, 0)), 1.2, true);
      if (me) { HUD.msg(tr('tipLost')); SND.beep(420, 0.25); COCKPIT.say('dmg'); }
    }
  } else if (part === 'tail') {
    if (D.tail > H * 0.32) { if (me) HUD.msg(tr('tailLost')); kill(u, from, 'tailX'); return; }
    if (D.tail > H * 0.15 && !D.tailSoft) { D.tailSoft = 1; if (me) { HUD.msg(tr('tailDmg')); COCKPIT.say('ctrl'); } }
  } else {
    if (D.eng > H * 0.3 && D.engOut < 1) { D.engOut = Math.min(1, D.engOut + (u.m.props && u.m.props.length > 1 ? 0.5 : 1)); D.eng = H * 0.16; if (me) { HUD.msg(tr('engOut')); SND.beep(300, 0.4); COCKPIT.say('engOut'); } }
    if (D.eng > H * 0.12 && D.fire <= 0) { D.fire = rand(8, 20); if (me) { HUD.msg(tr('engFire')); COCKPIT.say('fire'); } explosionFx(u.root.localToWorld(V3(0, u.m.cy, plane ? h.z * 0.6 : 0)), 1, true); }
  }
}
// each frame, a damaged aircraft that still flies: the fire burns it and may go out, the lost wing tip pulls it over (units.js, player.js)
const _pf = V3();
function partFrame(u, dt) {
  const D = u.dmg; if (!D) return null;
  if (D.fire > 0) {
    D.fire -= dt; u.hp -= u.maxHp * 0.012 * dt; if (u.hp <= 0) { kill(u, u.lastHit, 'fire'); return null; }
    const e = u.root.localToWorld(_pf.set(0, u.m.cy + (u.cls === 'plane' ? 0 : u.m.half.y * 0.5), u.cls === 'plane' ? u.m.half.z * 0.7 : 0));
    if (Math.random() < dt * 40) FIRE.add(e.x, e.y, e.z, u.vel.x * 0.98, u.vel.y * 0.98, u.vel.z * 0.98, rand(0.2, 0.45), 1.6, 0.5, 0xffd080, 0xe07a20, 0.95, 0, 1, 0);
    if (Math.random() < dt * 25) SMOKE.add(e.x, e.y, e.z, 0, 0.5, 0, rand(4, 8), 1.5, 6, 0x1d1a17, 0x55504a, 0.85, 0, 0.3, -0.1);
    if (D.fire <= 0 && (u.player || u.isPlayer) && u.alive) { HUD.msg(tr('fireOut')); COCKPIT.say('fireOut'); }
  }
  // what is left of the aircraft: a bank towards the shorter wing, more speed needed to fly, less power, softer pitch
  return { bank: (D.tipL - D.tipR) * 0.45, lift: 1 + 0.3 * (D.tipL + D.tipR), power: 1 - 0.55 * D.engOut, pitch: D.tailSoft ? 0.55 : 1 };
}
function kill(u, from, kind) {
  if (!u.alive) return;
  u.alive = false; u.hp = 0;
  if (u.kind === 'man') {
    u.m.fallDir = Math.random() < 0.5 ? -1.45 : 1.4; u.deadT = 0;
    if (u.inVeh) u.root.visible = false;
  } else {
    const p = unitCenter(u, V3());
    const big = u.S.boom || (u.cls === 'tank' ? 5 : u.cls === 'plane' || u.cls === 'heli' ? 4 : 3);
    if (isAir(u)) { for (const c of UNITS) if (c.inVeh === u && c.alive && !c.isPlayer) kill(c, from, kind); u.falling = true; u.fallSpin = rand(-2, 2); airKill(u, kind); }
    else {
      explosionFx(p, big);
      u.root.traverse(o => { if (o.isMesh && o.material !== M.glass) o.material = M.burnt; });
      if (u.m.turret && u.cls === 'tank' && Math.random() < 0.6) { u.popT = 0; u.popV = V3(rand(-2, 2), rand(9, 14), rand(-2, 2)); }
      addFire(u.root, V3(0, u.m.cy + 0.8, 0), u.cls === 'truck' ? 2 : 1.6, 90);
      if (u.voice) { killVoice(u.voice); u.voice = null; }
      // the crew and passengers die with it, or bail out burned
      for (const c of UNITS) if (c.inVeh === u && c.alive && !c.isPlayer) { if (Math.random() < 0.5) { c.inVeh = null; c.root.visible = true; c.pos.copy(u.pos).add(V3(rand(-3, 3), 0, rand(-3, 3))); damage(c, 70, 'blast', from); } else kill(c, from, kind); }
      if (u.S.boom) blast(p, u.S.boom * 1.5, 18 + u.S.boom * 2, 300, from, 'blast');
    }
    if (u.voice && !isAir(u)) { killVoice(u.voice); u.voice = null; }
  }
  onKill(u, from);
}
// ======================= AIRFRAME BREAK-UP =======================
// A shot-down aircraft does not drop like a stone: it keeps its speed and goes down along its path, how depends on what broke.
// Torn-off parts are cut out of the model's own triangles and fall by themselves.
const WRECKS = [];
const _bm = new THREE.Matrix4(), _bi = new THREE.Matrix4(), _bp = V3(), _bq = new THREE.Quaternion(), _be = new THREE.Euler();
// split the triangles of `u`'s model whose centre (in the model's frame) passes `test` off into a piece that flies on by itself
const _tv = [V3(), V3(), V3()];
// a triangle the edge of the break runs through is halved until the pieces are small: the break is clean, no long spikes stay on
function tearSplit(g0, t, M, test, keep, cut) {
  const names = Object.keys(g0.attributes), vert = i => { const v = {}; for (const k of names) { const a = g0.attributes[k], s = a.itemSize; v[k] = Array.from(a.array.subarray(i * s, (i + 1) * s)); } v.p = V3(...v.position).applyMatrix4(M); v.in = !!test(v.p); return v; };
  const mid = (a, b) => { const v = {}; for (const k of names) v[k] = a[k].map((q, i) => (q + b[k][i]) / 2); v.p = V3().addVectors(a.p, b.p).multiplyScalar(0.5); v.in = !!test(v.p); return v; };
  const go = (a, b, c, n) => {
    const ab = a.p.distanceToSquared(b.p), bc = b.p.distanceToSquared(c.p), ca = c.p.distanceToSquared(a.p), l = Math.max(ab, bc, ca);
    if (a.in === b.in && b.in === c.in) { (a.in ? cut : keep).push(a, b, c); return; }
    if (n <= 0 || l < 0.05) { (test(V3().add(a.p).add(b.p).add(c.p).divideScalar(3)) ? cut : keep).push(a, b, c); return; }
    if (l === ab) { const m = mid(a, b); go(a, m, c, n - 1); go(m, b, c, n - 1); } else if (l === bc) { const m = mid(b, c); go(a, b, m, n - 1); go(a, m, c, n - 1); } else { const m = mid(c, a); go(a, b, m, n - 1); go(m, b, c, n - 1); }
  };
  go(vert(t), vert(t + 1), vert(t + 2), 12);
}
// repaired: the lost pieces are back on the model
function airMend(u) { if (!u.torn) return; for (const [o, g, v] of u.torn) { if (o.geometry !== g) o.geometry.dispose(); o.geometry = g; o.visible = v; } u.torn = null; u.m.pts = null; }
function tearOff(u, test, kick = 6) {
  const root = u.root; root.updateMatrixWorld(true); _bi.copy(root.matrixWorld).invert();
  const g = new THREE.Group(); g.position.setFromMatrixPosition(root.matrixWorld); g.quaternion.setFromRotationMatrix(root.matrixWorld);
  const meshes = []; root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible && !Array.isArray(o.material) && !(u.m.disc && o === u.m.disc)) meshes.push(o); });
  let tris = 0; const box = new THREE.Box3();
  for (const o of meshes) {
    const g0 = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g0.attributes.position;
    if (!P || P.count > 90000 || g0.attributes.position.isInterleavedBufferAttribute) continue;
    _bm.multiplyMatrices(_bi, o.matrixWorld);
    const keep = [], cut = [], kx = [], cx = []; let pr = null;   // a propeller goes as a whole or stays as a whole
    if (u.m.props) for (let q = o; q && q !== root; q = q.parent) if (u.m.props.includes(q)) { pr = !!test(q.getWorldPosition(V3()).applyMatrix4(_bi)); break; }
    for (let t = 0; t + 2 < P.count; t += 3) {
      if (pr !== null) { if (pr) { cut.push(t); box.expandByPoint(_bp.fromBufferAttribute(P, t).applyMatrix4(_bm)); } else keep.push(t); continue; }
      let n = 0; for (let j = 0; j < 3; j++) if (test(_tv[j].fromBufferAttribute(P, t + j).applyMatrix4(_bm))) n++; if (n && n < 3) { tearSplit(g0, t, _bm, test, kx, cx); continue; }
      _bp.set((P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3, (P.getY(t) + P.getY(t + 1) + P.getY(t + 2)) / 3, (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3).applyMatrix4(_bm);
      if (test(_bp)) { cut.push(t); box.expandByPoint(_bp); } else keep.push(t);
    }
    for (const v of cx) box.expandByPoint(v.p);
    if (!cut.length && !cx.length) continue;
    const pick = (idx, ex) => {
      const ng = new THREE.BufferGeometry();
      for (const k in g0.attributes) {
        const a = g0.attributes[k], s = a.itemSize, arr = new a.array.constructor((idx.length * 3 + ex.length) * s);
        for (let j = 0; j < idx.length; j++) arr.set(a.array.subarray(idx[j] * s, (idx[j] + 3) * s), j * 3 * s); for (let j = 0; j < ex.length; j++) arr.set(ex[j][k], (idx.length * 3 + j) * s);
        ng.setAttribute(k, new THREE.BufferAttribute(arr, s, a.normalized));
      }
      return ng;
    };
    // the model's geometry may be shared with other aircraft of its type: give this one its own copy, never change the shared one
    if (!u.torn) u.torn = []; if (!u.torn.some(q => q[0] === o)) u.torn.push([o, o.geometry, o.visible]);
    if (keep.length || kx.length) o.geometry = pick(keep, kx); else o.visible = false;
    const pm = new THREE.Mesh(pick(cut, cx), o.material); pm.castShadow = true; pm.userData.own = true;
    pm.matrixAutoUpdate = false; pm.matrix.copy(_bm); g.add(pm); tris += cut.length + cx.length / 3;
  }
  if (!tris) return null;
  // the piece turns about its own middle, not about the middle of the whole aircraft
  const c = box.getCenter(V3()), sz = box.getSize(V3()), sh = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z);
  for (const pm of g.children) pm.matrix.premultiply(sh);
  g.position.copy(c).applyMatrix4(root.matrixWorld);
  scene.add(g); u.m.pts = null;   // its extremities are found again without the lost piece
  const w = { g, v: V3().copy(u.vel).add(V3(rand(-1, 1), rand(0, 1), rand(-1, 1)).multiplyScalar(kick)), w: V3(rand(-2.5, 2.5), rand(-2.5, 2.5), rand(-2.5, 2.5)), t: 0, smoke: Math.random() < 0.7, hit: false, rest: false,
    r: clamp(Math.min(sz.x, sz.y, sz.z) * 0.5 + 0.25, 0.3, 1.5), drag: 0.45 };
  WRECKS.push(w); return w;
}
// a whole moving part (a rotor) leaves the model as it is
function throwPart(o, vel, spin) {
  if (!o || !o.parent) return;
  o.updateMatrixWorld(true); const g = new THREE.Group(); g.position.setFromMatrixPosition(o.matrixWorld); g.quaternion.setFromRotationMatrix(o.matrixWorld);
  o.parent.remove(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); g.add(o); scene.add(g);
  WRECKS.push({ g, v: V3().copy(vel), w: spin, t: 0, smoke: false, hit: false, rest: false, r: 0.4, drag: 0.1, spinPart: o });
}
const _wd = V3();
// the first hard hit: a burst, the paint burns off, it keeps burning a while
function wreckHit(w, sp) {
  if (w.hit) return; w.hit = true;
  if (sp > 15) { explosionFx(V3().copy(w.g.position), w.spinPart ? 1 : 1.5); addFire(w.g, V3(0, 0.3, 0), 0.8, 30); } else debris(w.g.position, 6, 5, 0.8);
  w.g.traverse(o => { if (o.isMesh && o.material !== M.glass) o.material = M.burnt; });
}
function updateWrecks(dt) {
  for (let i = WRECKS.length - 1; i >= 0; i--) {
    const w = WRECKS[i], g = w.g, P = g.position; w.t += dt;
    if (w.rest) { if (w.t > 150) { scene.remove(g); g.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); WRECKS.splice(i, 1); } continue; }
    const h = heightAt(P.x, P.z), air = P.y > h + w.r + 0.05;
    if (air) {
      // falling: full gravity, the air slows it a little, it tumbles
      w.v.y -= 9.8 * dt; const k = 1 - Math.min(1, w.drag * dt); w.v.x *= k; w.v.z *= k; if (w.v.y < -65) w.v.y = -65;
    } else {
      // on the ground: it slides and rolls to a stop
      const k = Math.max(0, 1 - dt * 3.5); w.v.x *= k; w.v.z *= k; w.w.multiplyScalar(Math.max(0, 1 - dt * 3));
      if (w.v.y < 0) w.v.y = 0;
      if (Math.hypot(w.v.x, w.v.z) < 0.25 && w.w.lengthSq() < 0.05) { w.rest = true; w.t = 0; P.y = h + w.r * 0.6; continue; }
    }
    // walls and roofs stop it
    const sp = w.v.length();
    if (sp > 0.5) {
      _wd.copy(w.v).divideScalar(sp); const b = rayBld(P, _wd, sp * dt + w.r);
      if (b) { P.addScaledVector(_wd, Math.max(0, b.t - w.r)); wreckHit(w, sp); w.v.multiplyScalar(-0.2); w.v.y = Math.min(w.v.y, 0); w.w.multiplyScalar(0.5); }
    }
    P.addScaledVector(w.v, dt);
    _bq.setFromEuler(_be.set(w.w.x * dt, w.w.y * dt, w.w.z * dt)); g.quaternion.multiply(_bq);
    if (w.spinPart) w.spinPart.rotation.y += dt * 18 * Math.max(0, 1 - w.t / 6);
    // hitting the ground: a bounce off it if fast, then it settles
    const h2 = heightAt(P.x, P.z);
    if (P.y < h2 + w.r) {
      P.y = h2 + w.r; const vy = -w.v.y;
      if (vy > 3) { wreckHit(w, sp); const n = normalAt(P.x, P.z, _wd); const dn = w.v.dot(n); w.v.addScaledVector(n, -1.35 * dn); w.v.x *= 0.35; w.v.z *= 0.35; w.w.multiplyScalar(0.6).add(V3(rand(-1, 1), rand(-1, 1), rand(-1, 1))); }
      else w.v.y = 0;
    }
    if (w.smoke && w.t < 14 && Math.random() < dt * 18) SMOKE.add(P.x, P.y, P.z, 0, 0.5, 0, rand(3, 6), 1, 4, 0x1d1a17, 0x55504a, 0.7, 0, 0.3, -0.1);
    if (w.smoke && !w.hit && w.t < 4 && Math.random() < dt * 25) FIRE.add(P.x, P.y, P.z, 0, 0, 0, rand(0.2, 0.5), 1.2, 0.4, 0xffd080, 0xe07a20, 0.9, 0, 1, 0);
    if (w.t > 60) { w.rest = true; w.t = 0; }   // never left moving for ever
  }
}
// ---- the extremities of an aircraft: wing tips, nose, tail, fin top ----
// Found once per model from its own vertices, so a B-52's 56 m of wing touches the ground like it should.
function airPoints(u) {
  if (u.m.pts) return u.m.pts;
  const root = u.root; root.updateMatrixWorld(true); _bi.copy(root.matrixWorld).invert();
  const ex = { l: null, r: null, n: null, t: null, f: null }, val = { l: 1e9, r: -1e9, n: 1e9, t: -1e9, f: -1e9 }, v = V3();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible || (u.m.disc && o === u.m.disc)) return;
    const P = o.geometry.attributes.position; if (!P) return;
    _bm.multiplyMatrices(_bi, o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(_bm);
      if (v.x < val.l) { val.l = v.x; ex.l = v.clone(); } if (v.x > val.r) { val.r = v.x; ex.r = v.clone(); }
      if (v.z < val.n) { val.n = v.z; ex.n = v.clone(); } if (v.z > val.t) { val.t = v.z; ex.t = v.clone(); }
      if (v.y > val.f) { val.f = v.y; ex.f = v.clone(); }
    }
  });
  const pts = [];
  if (ex.l) pts.push({ p: ex.l, side: -1 }, { p: ex.r, side: 1 }, { p: ex.n, side: 0 }, { p: ex.t, side: 0 }, { p: ex.f, side: 0 });
  // halfway out along each wing too, so a wing laid on a ridge is caught between the tip and the body
  if (ex.l) pts.push({ p: ex.l.clone().multiplyScalar(0.5), side: -1 }, { p: ex.r.clone().multiplyScalar(0.5), side: 1 });
  return (u.m.pts = pts);
}
const _ap = V3();
function inBuilding(p) {
  for (const b of bldNear(p.x, p.z)) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y > b.y0 && p.y < b.y1) return true;
  return false;
}
// does any extremity touch the ground or a building? null, or { side: -1 left wing, 1 right wing, 0 nose, tail or fin }
function airTouch(u) {
  const pts = airPoints(u); u.root.updateMatrixWorld(true);
  for (const q of pts) {
    const p = u.root.localToWorld(_ap.copy(q.p));
    if (p.y < heightAt(p.x, p.z) + 0.2 || inBuilding(p)) return q;
  }
  return null;
}
// what breaks when an aircraft is killed, and the start of its fall
function airKill(u, kind) {
  const m = u.m, h = m.half, plane = u.cls === 'plane', heavy = kind === 'heat' || kind === 'ap' || kind === 'blast';
  const r = Math.random(); let side = Math.random() < 0.5 ? -1 : 1; u.root.updateMatrixWorld(true);
  if (kind === 'wingL') side = -1; else if (kind === 'wingR') side = 1;
  // flown into the ground or a mountain: it breaks up right there, nothing left to fly on
  const crash = kind === 'crash', tip = kind === 'wingL' ? -1 : kind === 'wingR' ? 1 : 0;   // a wing tip caught the ground or a house, or a wing was shot off
  const mode = kind === 'tailX' ? 'tail' : kind === 'rotorX' && !plane ? 'rotor' : tip ? 'wing' : crash ? 'blowup' : plane ? (heavy && r < 0.15 ? 'blowup' : r < 0.45 ? 'wing' : r < 0.62 ? 'tail' : 'engine') : (r < 0.4 ? 'tail' : r < 0.6 ? 'rotor' : 'engine');
  if (crash) { u.crash = true; u.vel.multiplyScalar(0.12); u.vel.y = Math.abs(u.vel.y) * 0.3; }
  // where the engines are: jets and turboprops by their props or at the back, helicopters on top
  const eng = plane ? (m.props && m.props.length ? m.props[Math.floor(Math.random() * m.props.length)].getWorldPosition(V3()).applyMatrix4(_bi.copy(u.root.matrixWorld).invert()) : V3(side * Math.min(1.2, h.x * 0.08), m.cy, h.z * 0.7)) : V3(0, m.cy + h.y * 0.5, h.z * 0.05);
  u.root.updateMatrixWorld(true);
  const ep = u.root.localToWorld(eng.clone());
  explosionFx(ep, plane ? 2.5 : 2, true); addFire(u.root, eng, plane ? 2.4 : 2, 90);
  const W = u.wreck = { mode, t: 0, side, eng, lift: plane ? { wing: 0.3, tail: 0.4, engine: 0.85, blowup: 0 }[mode] : 0, boomT: rand(1.5, 4), booms: mode === 'engine' ? 2 : 1, spin: 0 };
  if (!plane && u.vel.lengthSq() < 1) u.vel.set(-Math.sin(u.yaw) * 5, 0, -Math.cos(u.yaw) * 5);
  if (plane) {
    if (mode === 'wing' || mode === 'blowup') { const w = tearOff(u, p => p.x * side > 0 && airWing(h, p.x, p.z), 8); if (tip && w && !u.shotWing) { w.v.multiplyScalar(0.15); w.v.y = Math.abs(w.v.y) + 3; } }
    if (tip && !u.shotWing) u.vel.multiplyScalar(0.8);   // the wing digging into the ground drags it round
    if (mode === 'tail' || mode === 'blowup') tearOff(u, p => p.z > h.z * 0.58, 6);
    if (mode === 'blowup') { tearOff(u, p => p.x * -side > 0 && airWing(h, p.x, p.z), 10); explosionFx(u.root.localToWorld(V3(0, m.cy, 0)), 4, true); }
  } else {
    if (mode === 'tail') tearOff(u, p => p.z > h.z * 0.3, 5);
    if (mode === 'rotor' && m.rotor) { throwPart(m.rotor, V3().copy(u.vel).add(V3(rand(-6, 6), rand(8, 14), rand(-6, 6))), V3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))); m.rotor = null; if (m.disc) m.disc.visible = false; }
  }
}
// the fall itself, each frame until it hits the ground (units.js)
function airFall(u, dt) {
  const W = u.wreck || (u.wreck = { mode: 'engine', t: 0, side: 1, eng: V3(), lift: 0.6, boomT: 99, booms: 0, spin: 0 }), v = u.vel, plane = u.cls === 'plane';
  W.t += dt;
  const hs = Math.hypot(v.x, v.z);
  if (plane) {
    const S = W.mode;
    W.lift = Math.max(0, W.lift - dt * (S === 'engine' ? 0.025 : 0.06));
    const lift = 9.8 * W.lift * clamp(hs / ((u.S.stall || u.S.maxV * 0.27)), 0, 1.2);
    v.y += (lift - 9.8) * dt; if (v.y < -90) v.y = -90;
    const dr = S === 'blowup' ? 0.35 : S === 'tail' ? 0.18 : S === 'wing' ? 0.1 : 0.05; v.x *= 1 - dt * dr; v.z *= 1 - dt * dr;
    // the path curves towards the side that lost lift, the turn tightening as it goes down
    const turn = (S === 'wing' ? 0.5 : S === 'engine' ? 0.12 : S === 'tail' ? 0.3 : 0) * W.side * Math.min(1, W.t / 2);
    if (turn) { const c = Math.cos(turn * dt), s = Math.sin(turn * dt), x = v.x; v.x = x * c - v.z * s; v.z = x * s + v.z * c; }
    if (hs > 2) u.yaw = angLerp(u.yaw, Math.atan2(-v.x, -v.z), Math.min(1, dt * (S === 'tail' ? 0.6 : 3)));
    const path = Math.atan2(v.y, Math.max(1, hs));
    if (S === 'wing') { u.roll += W.side * dt * Math.min(4, 1 + W.t * 1.2); u.pitch = lerp(u.pitch, path, Math.min(1, dt * 2)); }
    else if (S === 'tail') { u.pitch -= dt * Math.min(2.2, 0.6 + W.t * 0.6); u.roll += dt * 0.4 * W.side; u.yaw += dt * W.side * 0.8; }
    else if (S === 'blowup') { u.pitch -= dt * 1.4; u.roll += dt * 2.6 * W.side; u.yaw += dt * 0.7; }
    else { u.roll = lerp(u.roll, W.side * 0.7, dt * 0.5); u.pitch = lerp(u.pitch, path, Math.min(1, dt * 1.5)); }
    // more explosions on the way down: a fuel tank, an engine; it may lose a wing too
    if (W.booms > 0 && (W.boomT -= dt) <= 0) {
      W.booms--; W.boomT = rand(2, 4); explosionFx(u.root.localToWorld(V3(W.side * rand(0, u.m.half.x * 0.3), u.m.cy, rand(-1, 1) * u.m.half.z * 0.4)), 2, true);
      if (S === 'engine' && Math.random() < 0.5) { W.mode = 'wing'; W.lift = Math.min(W.lift, 0.3); tearOff(u, p => p.x * W.side > 0 && airWing(u.m.half, p.x, p.z), 8); }
    }
  } else {
    const S = W.mode;
    if (S === 'tail') { W.spin = Math.min(5, W.spin + dt * 2.5); u.yaw += W.spin * dt * W.side; v.y = Math.max(v.y - 9.8 * dt, -14 - W.t * 2); v.x *= 1 - dt * 0.6; v.z *= 1 - dt * 0.6; u.roll = Math.sin(W.t * 3) * 0.25; u.pitch = lerp(u.pitch, -0.25, dt); }
    else if (S === 'rotor') { v.y -= 9.8 * dt; v.x *= 1 - dt * 0.15; v.z *= 1 - dt * 0.15; u.roll += dt * 0.9 * W.side; u.pitch -= dt * 0.5; }
    else { v.y = Math.max(v.y - 9.8 * dt, -11); const k = 1 - dt * 0.3; v.x *= k; v.z *= k; u.yaw += dt * 0.8 * W.side; u.roll = lerp(u.roll, 0.3 * W.side, dt); u.pitch = lerp(u.pitch, -0.2, dt); }
  }
  // a falling aircraft does not pass through houses: it smashes into them and drops down beside
  const sp = v.length();
  if (sp > 1) {
    _wd.copy(v).divideScalar(sp); const b = rayBld(u.pos, _wd, sp * dt + Math.min(6, u.m.half.z * 0.5));
    if (b && !W.bld) { W.bld = true; explosionFx(V3().copy(u.pos).addScaledVector(_wd, b.t), 3.5); blast(V3().copy(u.pos).addScaledVector(_wd, b.t), 1, 10, 150, u.lastHit); v.multiplyScalar(-0.1); W.lift = 0; if (W.mode === 'engine') W.mode = 'blowup'; }
    else if (b) { u.pos.addScaledVector(_wd, Math.max(0, b.t - 1)); u.onBld = true; return; }   // it comes to rest on the roof or against the wall
  }
  u.pos.addScaledVector(v, dt);
  if (Math.random() < dt * 30) { const e = u.root.localToWorld(_bp.copy(W.eng)); SMOKE.add(e.x, e.y, e.z, 0, 1, 0, rand(5, 9), 1.5, 6, 0x1d1a17, 0x55504a, 0.8, 0, 0.2, -0.1); }
}
function blast(p, size, radius, dmg, from, kind = 'blast') {
  explosionFx(p, size);
  for (const u of UNITS) {
    if (!u.alive) continue;
    const c = unitCenter(u, _v2), d = c.distanceTo(p); if (d > radius) continue;
    if (u.kind === 'man' && !u.inVeh && d > 2 && !losClear(_v3.copy(p).add(V3(0, 0.4, 0)), c)) continue;
    const k = (1 - d / radius) ** 1.6;
    if (u.kind === 'veh') u.hitAt = p;
    damage(u, dmg * k, kind, from, 'body', V3().copy(c).sub(p).normalize());
    if (u.kind === 'man' && !u.alive) u.m.fallDir = -1.45;
  }
  // a blast next to the player knocks the breath out of them
  if (PL && PL.body && PL.body.alive) { const d = camera.position.distanceTo(p); if (d < radius * 1.5) PL.deaf = Math.max(PL.deaf, clamp(1 - d / (radius * 1.5), 0, 1) * 2.5); }
  // nearby traps go off too
  for (const t of TRAPS) if (t.armed && t.pos.distanceTo(p) < radius * 0.5) triggerTrap(t, from);
  // splinters of a flak shell break up a bomb or a missile right next to it (only close: a falling stick of bombs does not set itself off)
  const sr = Math.min(radius * 0.6, 4);
  for (const q of PROJ) if (q.hp > 0 && q.t > 0.3) { const d = q.pos.distanceTo(p); if (d < sr) hitProj(q, dmg * (1 - d / sr), from); }
}

// ======================= GUNS =======================
const CAL = { ak: { dmg: 34, kind: 'bullet', sp: 715 }, akm: { dmg: 40, kind: 'bullet', sp: 715 }, svd: { dmg: 95, kind: 'bullet', sp: 830 }, bur: { dmg: 90, kind: 'bullet', sp: 740 }, zu: { dmg: 75, kind: 'hmg', sp: 970, he: 0.6 }, pkm: { dmg: 40, kind: 'bullet', sp: 825 }, hmg: { dmg: 70, kind: 'hmg', sp: 840 }, kpvt: { dmg: 90, kind: 'hmg', sp: 990 }, yakb: { dmg: 60, kind: 'hmg', sp: 860 }, gsh30: { dmg: 110, kind: 'hmg', sp: 870, he: 1.2 }, gsh23: { dmg: 80, kind: 'hmg', sp: 700 },
  // shotgun shells (shotgun.js): pel balls at once in a cone, dmg of one of them at the muzzle
  b12: { dmg: 22, kind: 'bullet', sp: 400, pel: 9, cone: 0.0075, range: 130 }, b23: { dmg: 27, kind: 'bullet', sp: 300, pel: 12, cone: 0.015, range: 90 } };
const shotSnd = cal => CAL[cal] && CAL[cal].pel ? 'sg' : cal === 'pkm' ? 'mg' : 'ak';
let tracerN = 0;
// A bullet is a body in flight: it leaves the barrel at its real speed, the air slows it (k, per metre) and it falls, so far away
// it comes down in an arc and arrives late. Each frame it goes one step on, and what lies on that step is hit.
// (aiming for the fall and the lead: ballistics.js)
const BUL = { list: [], g: 9.8, max: 1500 };
const BUL_K = { ak: 0.0011, akm: 0.0017, svd: 0.0008, bur: 0.0009, pkm: 0.0009, hmg: 0.0005, kpvt: 0.0004, yakb: 0.0005, zu: 0.0005, zur: 0.0005, gsh30: 0.0004, gsh23: 0.0007, b12: 0.0066, b23: 0.0085 };
function fireBullet(o, dir, cal, shooter, spread = 0) {
  if (shooter && PL.body && shooter.side !== PL.side) shooter.spotT = 4;
  if (CAL[cal].pel) return sguFire(o, dir, cal, shooter, spread);
  const D = dir.clone(); if (spread) { D.x += rand(-1, 1) * spread; D.y += rand(-1, 1) * spread; D.z += rand(-1, 1) * spread; } D.normalize();
  const b = bulPut(o, D, cal, shooter);
  if ((++tracerN) % (cal === 'ak' || cal === 'akm' || cal === 'pkm' ? 3 : 2) === 0 || cal === 'gsh30' || cal === 'zu' || cal === 'zur') bulTracer(b);
}
function bulPut(o, D, cal, shooter) {
  const C = CAL[cal];
  // from an aircraft its own speed is added
  const v = D.clone().multiplyScalar(C.sp + (shooter && isAir(shooter) && shooter.vel ? Math.max(0, shooter.vel.dot(D)) : 0));
  const b = { p: o.clone(), v, cal, C, k: BUL_K[cal] || 0.001, sh: shooter, ig: shooter && shooter.inVeh ? shooter.inVeh : shooter, s: 0, far: C.range || 1200, deep: PIT.deep, crack: !(shooter && PL.body && shooter.side !== PL.side), dead: false };
  if (BUL.list.length >= BUL.max) BUL.list.shift().dead = true;
  BUL.list.push(b); return b;
}
const _bd = V3();
function updateBullets(dt) {
  if (!dt) return; const L = BUL.list, deep = PIT.deep; let n = 0;
  try { for (let i = 0; i < L.length; i++) { const b = L[i]; if (!b.dead) { PIT.deep = b.deep; try { bulStep(b, dt); } catch (e) { b.dead = true; guardErr('bullet', e); } } } } finally { PIT.deep = deep; }
  for (const b of L) if (!b.dead) L[n++] = b; L.length = n;
}
function bulStep(b, dt) {
  const sp = b.v.length(), len = Math.min(sp * dt, b.far - b.s), D = _bd.copy(b.v).divideScalar(sp), r0 = castRay(b.p, D, len, b.ig), w = woodRay(b.p, D, r0 ? r0.t : len), r = w >= 0 ? { t: w, type: 'tree' } : r0, t = r ? r.t : len, pr = rayProj(b.p, D, t, b.ig);   // a bomb or a missile in the way
  // a bullet cracking past the player's head
  if (!b.crack) { _v2.copy(camera.position).sub(b.p); const al = _v2.dot(D); if (al <= t) { b.crack = true; if (b.s + al > 5 && al >= -1 && _v2.addScaledVector(D, -al).length() < 3) { SND.crack(camera.position); PL.supp = Math.min(1, PL.supp + 0.25); } } }
  if (r || pr) { b.dead = true; const end = V3().copy(b.p).addScaledVector(D, pr ? pr.t : t); b.p.copy(end); bulletHit(b, r, pr, end, D.clone()); return; }
  b.p.addScaledVector(D, len); b.s += len; if (b.s >= b.far - 0.01) { b.dead = true; return; }
  b.v.multiplyScalar(Math.exp(-b.k * len)); b.v.y -= BUL.g * dt;
}
function bulletHit(b, r, pr, end, D) {
  const C = b.C, shooter = b.sh, me = shooter && (shooter.isPlayer || shooter.player);
  if (pr) { impactFx(end, 'metal', D.clone().negate()); hitProj(pr.p, C.dmg * rand(0.85, 1.15), shooter); if (me) HUD.hitMark(pr.p.down ? 2 : 1); }
  else if (r.type === 'unit') {
    const u = r.u; if (u.kind === 'veh') u.hitAt = end; damage(u, C.dmg * rand(0.85, 1.15), C.kind, shooter, r.part, D);
    impactFx(end, u.kind === 'man' ? 'flesh' : 'metal', D.clone().negate());
    if (me) HUD.hitMark(u.kind === 'man' ? (u.alive ? 1 : 2) : (u.arm >= 2 && C.kind === 'bullet' ? 0 : 1));
  } else impactFx(end, r.type === 'ground' ? 'ground' : 'wall', normalAt(end.x, end.z, V3()));
  if (C.he) blast(end, 0.6 * C.he, 3, 40 * C.he, shooter, 'blast');
}

// ======================= PROJECTILES =======================
const PROJ = [];
const PSPEC = {
  rpg: { v: 120, g: 2, size: 2, r: 4, dmg: 520, kind: 'heat', life: 5, trail: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.04, 0.5, smat(0x4a5238), 0, 0, 0, 8); part(g, new THREE.ConeGeometry(0.06, 0.2, 8), smat(0x4a5238), 0, 0, -0.33, -Math.PI / 2); return g; } },
  shell115: { v: 900, g: 9.8, size: 2.4, r: 6, dmg: 700, kind: 'ap', life: 4, trail: 0 },
  he73: { v: 600, g: 9.8, size: 2, r: 5, dmg: 420, kind: 'heat', life: 4, trail: 0 },
  rocket: { v: 500, g: 3, size: 1.8, r: 6, dmg: 300, kind: 'blast', life: 4, trail: 1, spread: 0.012 },
  fiber: { v: 95, g: 0, size: 2.6, r: 5, dmg: 1700, kind: 'heat', life: 30, trail: 1, guided: 'fpv', mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.07, 0.9, smat(0x4a5238), 0, 0, 0, 10); part(g, new THREE.ConeGeometry(0.07, 0.22, 10), smat(0x2a2a28), 0, 0, -0.56, -Math.PI / 2); for (let i = 0; i < 4; i++) part(g, BOX(0.01, 0.16, 0.12), smat(0x2a2a28), Math.cos(i * 1.57) * 0.08, Math.sin(i * 1.57) * 0.08, 0.35, 0, 0, i * 1.57); return g; } },
  atgm: { v: 180, g: 0, size: 2.2, r: 4, dmg: 800, kind: 'heat', life: 8, trail: 1, guided: 'los' },
  stinger: { v: 380, g: 0, size: 1.6, r: 5, dmg: 520, kind: 'heat', life: 9, trail: 1, guided: 'heat' },
  aam: { v: 620, g: 0, size: 1.8, r: 7, dmg: 650, kind: 'heat', life: 10, trail: 1, guided: 'heat', turn: 2.2 },
  agm: { v: 340, g: 0, size: 3, r: 7, dmg: 1200, kind: 'heat', life: 12, trail: 1, guided: 'los' },
  s8: { v: 560, g: 3, size: 2.2, r: 8, dmg: 420, kind: 'blast', life: 4, trail: 1, spread: 0.01 },
  s24: { v: 450, g: 3, size: 3.5, r: 14, dmg: 950, kind: 'blast', life: 6, trail: 1, spread: 0.008, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.12, 1.4, smat(0x55574e), 0, 0, 0, 8); return g; } },
  r122: { v: 0, g: 9.8, size: 3.2, r: 13, dmg: 620, kind: 'blast', life: 30, trail: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.06, 1.6, smat(0x4b5233), 0, 0, 0, 8); return g; } },
  r227: { v: 0, g: 9.8, size: 4.5, r: 20, dmg: 1100, kind: 'blast', life: 40, trail: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.12, 2.6, smat(0x5a5f3e), 0, 0, 0, 8); return g; } },
  mortar: { v: 0, g: 9.8, size: 2.6, r: 11, dmg: 520, kind: 'blast', life: 20, trail: 0, bombish: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.06, 0.5, smat(0x3d4232), 0, 0, 0, 8); return g; } },
  r107: { v: 230, g: 2, size: 3, r: 13, dmg: 650, kind: 'blast', life: 12, trail: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.07, 0.85, smat(0x4a4a40), 0, 0, 0, 8); return g; } },
  fab9000: { v: 0, g: 9.8, size: 14, r: 150, dmg: 7000, kind: 'blast', life: 40, trail: 0, bombish: 1, mega: 1, mesh: () => { const g = PSPEC.bomb.mesh(); g.scale.setScalar(3.8); return g; } },
  fab1500: { v: 0, g: 9.8, size: 12, r: 58, dmg: 3200, kind: 'blast', life: 30, trail: 0, bombish: 1, mesh: () => { const g = PSPEC.bomb.mesh(); g.scale.setScalar(2.1); return g; } },
  rbk: { v: 0, g: 9.8, size: 3, r: 10, dmg: 300, kind: 'blast', life: 30, trail: 0, bombish: 1, cluster: 14, mesh: () => { const g = PSPEC.bomb.mesh(); g.scale.set(1.2, 1.2, 1.3); return g; } },
  mb_mix: { v: 0, g: 9.8, size: 1, r: 3, dmg: 60, kind: 'blast', life: 30, trail: 0, bombish: 1, mb: [['at', 7], ['ap', 10]], mesh: () => PSPEC.rbk.mesh() },
  mb_at: { v: 0, g: 9.8, size: 1, r: 3, dmg: 60, kind: 'blast', life: 30, trail: 0, bombish: 1, mb: [['at', 13]], mesh: () => PSPEC.rbk.mesh() },
  mb_oz: { v: 0, g: 9.8, size: 1, r: 3, dmg: 60, kind: 'blast', life: 30, trail: 0, bombish: 1, mb: [['oz', 11]], mesh: () => PSPEC.rbk.mesh() },
  odab: { v: 0, g: 9.8, size: 9, r: 40, dmg: 1900, kind: 'blast', life: 30, trail: 0, bombish: 1, fire: 1, mesh: () => { const g = PSPEC.bomb.mesh(); g.scale.setScalar(1.5); return g; } },
  fab500: { v: 0, g: 9.8, size: 7, r: 32, dmg: 1500, kind: 'blast', life: 30, trail: 0, bombish: 1, mesh: () => { const g = PSPEC.bomb.mesh(); g.scale.setScalar(1.4); return g; } },
  bomb: { v: 0, g: 9.8, size: 5, r: 22, dmg: 900, kind: 'blast', life: 30, trail: 0, bombish: 1, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.2, 1.6, smat(0x4b5233), 0, 0, 0, 12); part(g, new THREE.ConeGeometry(0.2, 0.5, 12), smat(0x4b5233), 0, 0, -1.05, -Math.PI / 2); for (let i = 0; i < 4; i++) part(g, BOX(0.02, 0.5, 0.4), smat(0x4b5233), 0, 0, 0.9, 0, 0, i * Math.PI / 4 * 2); return g; } },
  grenade: { v: 0, g: 9.8, size: 1.2, r: 7, dmg: 220, kind: 'blast', life: 3.6, trail: 0, bounce: true, mesh: () => { const g = new THREE.Group(); const s = new THREE.SphereGeometry(0.05, 10, 8); s.scale(1, 1.3, 1); part(g, s, smat(0x3f4a2e)); return g; } },
  // new types go to the end: the network sends a projectile type as its number in this list
  // S-13: a 122-mm rocket between the S-8 and the S-24, it goes through a roof or a dug-in vehicle
  s13: { v: 530, g: 3, size: 2.8, r: 11, dmg: 700, kind: 'blast', life: 5, trail: 1, spread: 0.009, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.07, 1.1, smat(0x55574e), 0, 0, 0, 8); part(g, new THREE.ConeGeometry(0.07, 0.25, 8), smat(0x55574e), 0, 0, -0.67, -Math.PI / 2); return g; } },
  // S-25: the 340-mm monster, four of them flatten a compound
  s25: { v: 420, g: 3, size: 5, r: 20, dmg: 1600, kind: 'blast', life: 7, trail: 1, spread: 0.006, mesh: () => { const g = new THREE.Group(); tubeZ(g, 0.17, 1.9, smat(0x5b5d52), 0, 0, 0, 10); part(g, new THREE.ConeGeometry(0.17, 0.5, 10), smat(0x5b5d52), 0, 0, -1.2, -Math.PI / 2); return g; } },
  // KAB: a guided bomb, it glides onto the point the pilot marked when he dropped it
  kab500: { v: 0, g: 9.8, size: 7, r: 30, dmg: 1600, kind: 'blast', life: 40, trail: 0, bombish: 1, guided: 'kab', mesh: () => kabMesh(1.4) },
  kab1500: { v: 0, g: 9.8, size: 12, r: 56, dmg: 3300, kind: 'blast', life: 40, trail: 0, bombish: 1, guided: 'kab', mesh: () => kabMesh(2.1) },
  // a cruise missile: launched far from the target, it flies low over the hills and dives onto the point
  cruise: { v: 240, g: 0, size: 10, r: 45, dmg: 2600, kind: 'blast', life: 90, trail: 1, guided: 'cruise', mesh: () => { const g = new THREE.Group(), m = smat(0x8a8d86); tubeZ(g, 0.3, 5.5, m, 0, 0, 0, 12); part(g, new THREE.ConeGeometry(0.3, 0.9, 12), m, 0, 0, -3.2, -Math.PI / 2); part(g, BOX(3.4, 0.05, 0.7), m, 0, 0, 0.2); part(g, BOX(0.05, 0.8, 0.5), m, 0, 0.45, 2.5); part(g, BOX(1.4, 0.05, 0.45), m, 0, 0, 2.5); return g; } },
  // a winged (gliding) bomb: a KAB with a wing kit that unfolds after the drop; it glides 1 m down for every 15 forward,
  // so from 2 km up it reaches 30 km out, and the laser brings it onto the target
  upab500: { v: 0, g: 9.8, size: 7, r: 30, dmg: 1600, kind: 'blast', life: 160, trail: 0, bombish: 1, guided: 'kab', glide: 15, mesh: () => glideMesh(1.4) },
  upab1500: { v: 0, g: 9.8, size: 12, r: 56, dmg: 3300, kind: 'blast', life: 160, trail: 0, bombish: 1, guided: 'kab', glide: 15, mesh: () => glideMesh(2.1) },
};
// a guided bomb with a long thin wing on its back (the wing kit) and a tail of its own
function glideMesh(s) {
  const g = kabMesh(1), m = smat(0x6b6f5a);
  part(g, BOX(3.2, 0.03, 0.32), m, 0, 0.24, -0.1); part(g, BOX(0.1, 0.12, 0.5), m, 0, 0.18, -0.1);
  g.scale.setScalar(s); return g;
}
// a bomb with canards on the nose and a seeker head
function kabMesh(s) {
  const g = PSPEC.bomb.mesh();
  for (let i = 0; i < 4; i++) part(g, BOX(0.02, 0.32, 0.22), smat(0x6b6f5a), 0, 0, -0.62, 0, 0, i * Math.PI / 2);
  part(g, new THREE.SphereGeometry(0.11, 10, 8), smat(0x1e1e1c), 0, 0, -1.28);
  g.scale.setScalar(s); return g;
}
// ---- munitions that can be shot down ----
// Bombs, guided bombs and missiles in the air have strength: bullets and shell splinters can break them up, and then
// they burst in the air where they were hit. Other rockets and shells are too small and fast to hit.
const PHP = { bomb: 120, fab500: 180, fab1500: 340, fab9000: 800, rbk: 120, mb_mix: 120, mb_at: 120, mb_oz: 120, odab: 150, kab500: 180, kab1500: 340, upab500: 180, upab1500: 340,
  cruise: 220, agm: 90, aam: 40, stinger: 25, atgm: 40, s24: 90, s25: 130, r227: 120 };
const projR = p => clamp(p.S.size * 0.25, 1.2, 3);   // how close a bullet has to pass: a generous hit sphere
let onProjDown = () => {};   // multiplayer: tells the others a munition was shot down
// the first munition a ray goes through: { t, p }
function rayProj(o, d, maxD, ignore) {
  let best = maxD, hit = null;
  for (const p of PROJ) {
    if (!(p.hp > 0) || p.rep || p.t < 0.3 || (ignore && p.owner === ignore)) continue;
    const R = projR(p); _rv.copy(p.pos).sub(o); const along = _rv.dot(d);
    if (along < 0 || along > best + R) continue;
    const off2 = _rv.lengthSq() - along * along; if (off2 > R * R) continue;
    const t = along - Math.sqrt(R * R - off2); if (t < best) { best = Math.max(0, t); hit = p; }
  }
  return hit ? { t: best, p: hit } : null;
}
function hitProj(p, dmg, from) {
  if (!(p.hp > 0) || p.rep) return;   // a copy from another player: the one who launched it decides
  p.hp -= dmg; if (p.hp <= 0) { p.downBy = from || null; p.down = true; }
}
const projMeshDefault = () => { const g = new THREE.Group(); tubeZ(g, 0.05, 0.4, smat(0x333333), 0, 0, 0, 6); return g; };
function launch(type, o, v, owner, target = null) {
  const S = PSPEC[type], mesh = (S.mesh || projMeshDefault)(); mesh.position.copy(o); scene.add(mesh);
  const p = { type, S, pos: o.clone(), vel: v.clone(), owner, side: owner ? owner.side : 'none', t: 0, mesh, target, armT: type === 'rpg' ? 0.05 : 0, hp: PHP[type] || 0 };
  PROJ.push(p);
  if (S.trail || S.tk || type === 'shell115' || type === 'he73') SND.whoosh(o);
  return p;
}
// the optical fibre unreeling behind a guided missile: it lies down on the ground slowly and fades after the hit
const FIBERS = [], fiberMat = new THREE.LineBasicMaterial({ color: 0xd8dde2, transparent: true, opacity: 0.75 });
function fiberStart(p, from) {
  const N = 400, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setDrawRange(0, 0);
  const line = new THREE.Line(g, fiberMat); line.frustumCulled = false; scene.add(line);
  const F = { p, line, n: 0, N, t: 0, dead: 0, base: from.clone() }; FIBERS.push(F); p.fiber = F; fiberPoint(F, from); return F;
}
function fiberPoint(F, at) {
  const a = F.line.geometry.attributes.position;
  if (F.n >= F.N) { a.array.copyWithin(3, 6); F.n = F.N - 1; }   // keep the start at the launcher, thin the middle
  a.setXYZ(F.n++, at.x, at.y, at.z); a.needsUpdate = true; F.line.geometry.setDrawRange(0, F.n);
}
function updateFibers(dt) {
  for (let i = FIBERS.length - 1; i >= 0; i--) {
    const F = FIBERS[i], a = F.line.geometry.attributes.position; F.t += dt;
    if (F.p && PROJ.includes(F.p)) { if ((F.k = (F.k || 0) + dt) > 0.08) { F.k = 0; fiberPoint(F, F.p.pos); } }
    else { F.p = null; F.dead += dt; }
    for (let k = 1; k < F.n - 1; k++) { const y = a.getY(k), h = heightAt(a.getX(k), a.getZ(k)) + 0.05; if (y > h) a.setY(k, Math.max(h, y - dt * 1.2)); }
    a.needsUpdate = true;
    if (F.dead > 25) { scene.remove(F.line); F.line.geometry.dispose(); FIBERS.splice(i, 1); }
  }
}
function fireFiber(u, steer, aimAt) {
  if (!(u.ammoF > 0) || (u.fiberCd || 0) > 0) return null;
  u.ammoF--; u.fiberCd = 4;
  const dir = muzzleDir(u), o = muzzleWorld(u).add(V3(0, 0.3, 0)).addScaledVector(dir, 0.6);
  const p = launch('fiber', o, dir.clone().multiplyScalar(40), u); p.steer = steer; if (aimAt) { p.aim = aimAt; p.S = Object.assign({}, PSPEC.fiber, { guided: 'los' }); }
  fiberStart(p, o); muzzleFx(o, dir, true); SND.shot(o, 'big');
  for (let i = 0; i < 10; i++) SMOKE.add(o.x - dir.x * 1.5, o.y, o.z - dir.z * 1.5, -dir.x * 5 + rand(-1, 1), rand(0, 1), -dir.z * 5 + rand(-1, 1), rand(1.5, 3), 0.6, 3, 0xc9c2b5, 0xd6d0c4, 0.7, 0, 1.4, -0.1);
  return p;
}
// artillery: a lobbed shot that comes down on a point; rockets fly flat and fast, the mortar bomb climbs high
function artyFire(u, T) {
  const A = u.S.arty; if (!A || u.reload > 0 || u.salvo > 0) return false;
  const d = Math.hypot(T.x - u.pos.x, T.z - u.pos.z); if (d > A.range) return false;
  u.salvo = A.n; u.salvoT = 0; u.artyShots = (u.artyShots || 0) + 1; u.salvoAt = T.clone(); u.reload = A.reload; return true;
}
function artyStep(u, dt) {
  if (!(u.salvo > 0) || !u.alive) return;
  if ((u.salvoT -= dt) > 0) return;
  const A = u.S.arty, S = PSPEC[A.p]; u.salvoT = A.rate; u.salvo--;
  const T = u.salvoAt, tx = T.x + rand(-1, 1) * A.spread, tz = T.z + rand(-1, 1) * A.spread, ty = heightAt(tx, tz);
  const o = muzzleWorld(u), d = Math.hypot(tx - o.x, tz - o.z), t = A.high ? 7 + d / 260 : 1.5 + d / (A.tof || 260);
  const v = V3((tx - o.x) / t, (ty - o.y) / t + 0.5 * S.g * t, (tz - o.z) / t);
  const p = launch(A.p, o, v, u); if (A.p === 'mortar') p.armT = 1;
  muzzleFx(o, v.clone().normalize(), true); SND.shot(o, 'big');
  for (let i = 0; i < 4; i++) SMOKE.add(o.x, o.y, o.z, rand(-2, 2), rand(0, 2), rand(-2, 2), rand(2, 4), 0.5, 4, 0xc9c2b5, 0xd6d0c4, 0.7, 0, 1.6, -0.05);
}
// the angle the tubes rise to for a shot at distance d
const artyElev = (u, d) => u.S.arty.cruise ? u.m.gun.rotation.x : u.S.arty.el ? u.S.arty.el(d) : u.S.arty.high ? 1.0 : clamp(0.15 + d / 6000, 0.15, 0.8);
// ---- laser guidance of KABs and cruise missiles ----
// The aircraft that dropped the weapon keeps its laser on the target, like a real targeting pod: a locked enemy is tracked
// while the aircraft lives and sees it, and the seeker leads a moving target. With no enemy locked the player's laser
// follows the crosshair and locks onto an enemy when it comes under it. When the aircraft is shot down or loses sight
// of the target, the weapon flies on to the last spot it saw; when the target dies the spot stays on the wreck.
const _lzA = V3(), _lzB = V3();
const AGM_LZ = Object.assign({}, PSPEC.agm, { guided: 'laser', life: 24 });   // a Kh-25 from a jet: about 8 km
function laserOn(p, owner, target) {
  if (!p.aim) return;
  p.lase = { u: target && target.alive ? target : null, spot: V3().copy(target && target.alive ? target.pos : p.aim), v: V3(), last: null, vis: true, lk: 0, fk: 0.3,
    free: owner && owner.player && typeof kabTarget === 'function' ? () => { const T = PL.veh === owner ? kabTarget(owner, p.S.nuke) : null; return T && T.p && p.S.nuke && Math.hypot(T.p.x - owner.pos.x, T.p.z - owner.pos.z) < 1500 ? null : T; } : null };
  if (p.S.nuke && p.lase.free && !p.lase.u) p.lase.base = laserBases(owner).find(b => Math.hypot(b.x - p.aim.x, b.z - p.aim.z) < 1) || null;   // locked on a base: it stays there
}
function laserStep(p, dt) {
  const L = p.lase, own = p.owner;
  if (!own || !own.alive || own.falling) return;   // no designator: the weapon holds the last spot
  if (L.u && (!L.u.alive || L.u.inVeh)) { L.u = null; L.v.set(0, 0, 0); }
  if (!L.u && !L.base && L.free && (L.fk -= dt) <= 0) {   // the pilot holds the laser with the crosshair
    L.fk = 0.15; const T = L.free();
    if (T && T.u) { L.u = T.u; L.last = null; L.vis = true; } else if (T && T.b) { L.base = T.b; L.spot.copy(T.p); HUD.msg(tr('lzLock').replace('%', T.b.name)); } else if (T && T.p) L.spot.copy(T.p);
  }
  if (L.u) {
    const tp = L.u.pos;
    if (L.last && dt > 0) { _lzA.copy(tp).sub(L.last).divideScalar(dt); L.v.lerp(_lzA, Math.min(1, dt * 2.5)); L.last.copy(tp); }
    else L.last = V3().copy(tp);
    if ((L.lk -= dt) <= 0) { L.lk = 0.25; _lzB.copy(own.pos); _lzB.y -= 2; L.vis = losClear(_lzB, unitCenter(L.u, V3())); }
    if (L.vis) L.spot.copy(tp);
  }
  // the seeker leads the spot by the time left to fly
  const tgo = clamp(p.pos.distanceTo(L.spot) / Math.max(60, p.vel.length()), 0, 25);
  p.aim.copy(L.spot); if (L.u && L.vis) p.aim.addScaledVector(L.v, tgo);
  p.aim.y = L.u && L.vis ? Math.max(heightAt(p.aim.x, p.aim.z), L.spot.y) : heightAt(p.aim.x, p.aim.z);
}
// ---- flares against a heat seeker ----
// Every burst of flares gets one try at pulling the missile off. A hot engine stays brighter than the flare: on
// afterburner or full power a burst seldom works; idle throttle (S in a jet) helps a lot, a helicopter can only drop
// the collective. The seeker keeps the target if it flies straight away from it: turning hard across the missile's
// path (beaming) lets the flare fall out of its view with the target gone from it. Too early (far out) or too late
// (a few metres) works badly. AI crews are taken to fly the evasive turn themselves.
const _ht = V3();
function heatTrack(p, tg, dt) {
  // the target's velocity and turn rate as the seeker sees them
  if (p.htP && dt > 0) {
    _ht.copy(tg.pos).sub(p.htP).divideScalar(dt);
    if (p.htV) { const a = p.htV.lengthSq() > 1 && _ht.lengthSq() > 1 ? p.htV.angleTo(_ht) / dt : 0; p.htW = lerp(p.htW || 0, Math.min(a, 2), Math.min(1, dt * 4)); p.htV.lerp(_ht, Math.min(1, dt * 6)); }
    else p.htV = _ht.clone();
    p.htP.copy(tg.pos);
  } else p.htP = tg.pos.clone();
  const ft = tg.flareT || 0, burst = ft > (p.htF ?? 0) + 0.5; p.htF = ft;
  if (!burst || !p.htV) return;
  const P = flareChance(p, tg);
  if (Math.random() < P) {
    p.target = null;
    p.decoy = { pos: tg.pos.clone(), vel: p.htV.clone().multiplyScalar(0.6), t: 0 };
    if (tg.player) HUD.msg(tr('flareOk'));
  } else if (tg.player) HUD.msg(tr(P < 0.15 ? 'flareHot' : 'flareMiss'));
}
// The seeker sees only a cone of 55 degrees round the nose, and the fins can bend the path no harder than 25-30 g: at full
// speed that is a circle of a kilometre. A missile that has gone past has lost its target for good and flies straight on
const SEEK_COS = Math.cos(55 * Math.PI / 180), _hd = V3(), _hv = V3(), _hx = V3();
function heatSteer(p, at, vel, dt) {   // false: the target is out of the seeker's sight
  const S = p.S, sp = p.vel.length() || 1, d = _hd.copy(at).sub(p.pos).length() || 1; _hv.copy(p.vel).divideScalar(sp);
  if (p.t > 0.7 && _hd.dot(_hv) / d < SEEK_COS) return false;
  if (vel) _hd.addScaledVector(vel, Math.min(d / Math.max(sp, S.v * 0.6), 4));   // it leads a target that crosses
  _hd.normalize(); const a = _hv.angleTo(_hd), w = p.t < 0.8 ? 2.5 : (S.load || (S.turn ? 30 : 25)) * 9.8 / Math.max(sp, 120);
  if (a > 1e-4) { _hx.crossVectors(_hv, _hd); if (_hx.lengthSq() > 1e-8) _hv.applyAxisAngle(_hx.normalize(), Math.min(a, w * dt)); }
  p.vel.copy(_hv).multiplyScalar(lerp(sp, S.v, Math.min(1, dt * 2.5))); return true;
}
function flareChance(p, tg) {
  const toT = _v1.copy(tg.pos).sub(p.pos), d = toT.length() || 1, v = p.htV, sp = v.length();
  const beam = sp > 3 ? Math.sqrt(Math.max(0, 1 - (toT.dot(v) / (d * sp)) ** 2)) : 0;   // 1 flying across the missile's line, 0 straight away or at it
  const man = clamp(0.6 * beam + 0.4 * clamp((p.htW || 0) / 0.45, 0, 1), 0, 1);
  const heat = tg.player && tg.heat != null ? tg.heat : 0.8;
  const tim = d < 120 ? 0.35 : d > 3000 ? 0.4 : d > 2000 ? 0.75 : 1;
  let P = (0.15 + 0.75 * man) * clamp(1.15 - heat * 0.85, 0.02, 1.1) * tim;
  if (!tg.player) P = Math.max(P, 0.5 * tim);
  return clamp(P, 0.01, 0.92);
}
function updateProjectiles(dt) {
  updateBullets(dt); updateFibers(dt);
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const p = PROJ[i]; if (!p) continue; const S = p.S; PROJ.cur = p; p.t += dt;
    if (p.down) {   // shot down: it bursts in the air where it was hit, a burning trail of smoke falls after it
      PROJ.splice(i, 1); onProjDown(p); projBurst(p);   // out of the list first: a burst that fails must not come again
      if (p.downBy && (p.downBy.isPlayer || p.downBy.player)) HUD.msg(tr('projDown'));
      continue;
    }
    if (p.lase && p.aim) laserStep(p, dt);
    // guidance: the Stinger chases the hottest aircraft in front of it (a flare can fool it), the ATGM follows the gunner's aim
    if (S.guided === 'radar') radSteer(p, dt);   // js/radar.js
    else if (S.guided === 'heat' && p.target) {
      const tg = p.target;
      if (!tg.alive && !tg.falling) p.target = null;
      else {
        heatTrack(p, tg, dt);
        if (p.target && !heatSteer(p, unitCenter(tg, _v2), p.htV, dt)) { p.target = null; if (tg.player) HUD.msg(tr('seekLost')); }
      }
    } else if (S.guided === 'heat' && p.decoy) {   // gone for a flare: it chases the burning flare as it falls behind
      const D = p.decoy; D.t += dt; D.vel.multiplyScalar(Math.max(0, 1 - dt * 1.5)); D.vel.y -= 3 * dt; D.pos.addScaledVector(D.vel, dt);
      if (D.t >= 4 || !heatSteer(p, D.pos, null, dt)) p.decoy = null;
    } else if (S.guided === 'fpv' && p.steer) { _v1.copy(p.steer()).multiplyScalar(S.v); p.vel.lerp(_v1, Math.min(1, dt * 3.2)); }   // the operator flies it through the fibre
    else if (S.guided === 'los' && p.aim && !p.past) { _v1.copy(p.aim()).sub(p.pos); if (p.t > 0.6 && _v1.dot(p.vel) < 0) { p.past = true; _v1.copy(p.vel); } _v1.normalize().multiplyScalar(S.v); p.vel.lerp(_v1, Math.min(1, dt * 2)); }
    else if (S.guided === 'laser' && p.aim) {   // under its own engine straight to the laser spot; one that has gone past flies on
      _v1.copy(p.aim); if (p.lase && p.lase.u) _v1.y += 1; _v1.sub(p.pos); if (p.t > 0.8 && _v1.dot(p.vel) < 0) p.past = true;
      if (!p.past) p.vel.lerp(_v1.normalize().multiplyScalar(S.v), Math.min(1, dt * (p.t < 0.5 ? 1 : 3)));
    }
    else if (S.guided === 'kab' && p.aim) {
      // the guided bomb glides onto the point on its wings and fins: no flatter than 1 m down for every 6 forward
      // (so from 1 km up it reaches 6 km out), steeper when the point is close below; it never turns back
      const T = p.aim, dx = T.x - p.pos.x, dz = T.z - p.pos.z, dh = Math.max(1, Math.hypot(dx, dz));
      if (dx * p.vel.x + dz * p.vel.z > 0 || dh < 30) {
        _v1.set(dx / dh, Math.min((T.y - p.pos.y) / dh, -1 / (S.glide || 6)), dz / dh).normalize().multiplyScalar(S.glide ? clamp(p.vel.length(), 150, 240) : Math.max(120, p.vel.length()));   // the wings hold a gliding bomb's speed
        p.vel.lerp(_v1, Math.min(1, dt * (p.lase && dh < 400 ? 2.4 : 1.2)));   // the fins bite harder in the last seconds on a laser spot
        p.vel.y += S.g * dt;   // the wings carry its weight while it glides: it keeps the glide path instead of sagging under it
      }
    } else if (S.guided === 'cruise' && p.aim) {
      // the cruise missile hugs the ground 45 m up, looking ahead for hills, and dives in the last 350 m
      const T = p.aim, dx = T.x - p.pos.x, dz = T.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 350) {
        let gh = heightAt(p.pos.x, p.pos.z); for (let s = 0.4; s < 4.9; s += 0.4) if (s * 240 < d) gh = Math.max(gh, heightAt(p.pos.x + p.vel.x * s, p.pos.z + p.vel.z * s));
        _v1.set(dx / d, clamp((gh + 45 - p.pos.y) / 60, -0.5, 0.6), dz / d).normalize();
      } else _v1.set(dx, T.y - p.pos.y, dz).normalize();
      p.vel.lerp(_v1.multiplyScalar(S.v), Math.min(1, dt * (d > 350 ? 1.2 : 3)));
    }
    if (p.type === 'rocket' || p.type === 'stinger' || p.type === 'aam') p.vel.multiplyScalar(1 + dt * 0.3 * (p.t < 1.5 ? 1 : 0));
    p.vel.y -= S.g * dt;
    const step = p.vel.length() * dt; _v1.copy(p.vel).normalize();
    let hit = step > 0 ? castRay(p.pos, _v1, step, p.t < 0.3 || S.bombish || (p.armT && p.t < p.armT) ? p.owner && (p.owner.inVeh || p.owner) : null) : null;
    if (S.shr && step > 0 && tkSoon(p, _v1, step)) { PROJ.splice(i, 1); explode(p, p.pos); continue; }   // shells.js
    if (step > 0 && !S.thru && p.t > 0.02 && p.pos.y - heightAt(p.pos.x, p.pos.z) < 35) { const w = woodRay(p.pos, _v1, hit ? hit.t : step); if (w >= 0) hit = { t: w, type: 'tree' }; }   // a trunk in the way (js/trees.js)
    // a proximity fuse for the Stinger
    if (!hit && S.bombish && p.pos.y + p.vel.y * dt <= heightAt(p.pos.x, p.pos.z)) hit = { t: Math.max(0, (p.pos.y - heightAt(p.pos.x, p.pos.z)) / Math.max(1, -p.vel.y)) * p.vel.length(), type: 'ground' };
    if ((S.guided === 'heat' || S.guided === 'radar') && p.target && p.target.alive) {   // the nearest point of this step to the target, not only its ends: a fast missile covers ten metres a frame
      const s = clamp(_hd.copy(unitCenter(p.target, _v2)).sub(p.pos).dot(_v1), 0, step); if ((!hit || hit.t >= s) && _hd.addScaledVector(_v1, -s).length() < (S.fuse || 8)) hit = { t: s, type: 'unit', u: p.target };
    }
    if (S.bounce) {
      if (hit && hit.type !== 'unit') { p.pos.addScaledVector(_v1, Math.max(0, hit.t - 0.1)); const wall = hit.type === 'bld' ? bncWall(p.pos, _v1, hit.t > 0.1 ? 0.1 : hit.t) : null; if (wall) bncOff(p.vel, wall); else p.vel.reflect(hit.type === 'ground' ? normalAt(p.pos.x, p.pos.z, V3()) : bncTrunk(_v1)).multiplyScalar(0.35); hit = null; }
      else p.pos.addScaledVector(p.vel, dt);
      if (p.t > S.life) { PROJ.splice(i, 1); explode(p, p.pos); continue; }
    } else if (hit || p.t > S.life) {
      if (hit) p.pos.addScaledVector(_v1, hit.t);
      PROJ.splice(i, 1);
      if (hit && hit.type === 'unit' && hit.u && hit.u.kind === 'veh') hit.u.hitAt = p.pos.clone();
      if (hit && hit.type === 'unit' && hit.u) damage(hit.u, tkHit(p, hit.u, _v1), S.kind, p.owner, 'body', _v1.clone());
      explode(p, p.pos, hit); continue;
    } else p.pos.addScaledVector(p.vel, dt);
    p.mesh.position.copy(p.pos); if (p.vel.lengthSq() > 1) p.mesh.lookAt(_v2.copy(p.pos).sub(p.vel));
    if (S.trail && p.t > 0.02) {
      SMOKE.add(p.pos.x, p.pos.y, p.pos.z, rand(-0.3, 0.3), rand(0, 0.5), rand(-0.3, 0.3), rand(1.5, 3), 0.4, 2.2, 0xc9c2b5, 0xdcd6cc, 0.7, 0, 0.5, -0.1);
      FIRE.add(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, 0.06, 0.5, 0.2, 0xfff0b0, 0xff8030, 1, 0);
    }
    if (S.bombish || S.tk || p.type === 'shell115' || p.type === 'he73') FIRE.add(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, 0.03, S.bombish ? 0 : 0.3, 0.1, 0xffe0a0, 0xff9a40, 0.8, 0);
  }
}
// which faces of a wall or a floor a thrown grenade has met: every solid is a box along the axes, so a step back along one axis only comes out of it through the face that was hit
function bncWall(o, d, t) {
  const H = o.clone().addScaledVector(d, t + 0.002), n = V3(); let any = false;
  for (const k of ['x', 'y', 'z']) { if (Math.abs(d[k]) < 1e-4) continue; const s = Math.sign(d[k]), q = H.clone(), v = V3(); q[k] -= s * 0.06; v[k] = s; const r = rayBld(q, v, 0.07); if (r && r.t > 0.005) { n[k] = -s; any = true; } }
  return any ? n : null;
}
// off clay or concrete it keeps most of its speed along the surface and little of the speed into it
function bncOff(v, n) {
  const f = n.y ? 0.5 : 0.7;
  for (const k of ['x', 'y', 'z']) v[k] *= n[k] ? (v[k] * n[k] < 0 ? -0.27 : 1) : f;
}
// a round trunk: it glances off to either side
function bncTrunk(d) { const a = rand(-1.1, 1.1), c = Math.cos(a), s = Math.sin(a); return V3(-d.x * c + d.z * s, 0, -d.z * c - d.x * s).normalize(); }
// a munition shot down in the air: it goes off where it is, without its cluster or fire, plus smoke and burning bits
function projBurst(p) {
  p.hp = 0; p.down = false; p.burst = true;
  const S = p.S; p.S = Object.assign({}, S, { cluster: 0, fire: 0, mega: 0 });
  explode(p, p.pos);
  for (let k = 0; k < 14; k++) SMOKE.add(p.pos.x, p.pos.y, p.pos.z, rand(-4, 4) + p.vel.x * 0.1, rand(-6, 2), rand(-4, 4) + p.vel.z * 0.1, rand(3, 6), 3, 9, 0x3a3631, 0x6a645c, 0.8, 0, 1.2, -0.05);
  for (let k = 0; k < 10; k++) FIRE.add(p.pos.x, p.pos.y, p.pos.z, rand(-15, 15), rand(-10, 8), rand(-15, 15), rand(0.6, 1.4), 0.6, 0.3, 0xffe0a0, 0xff6020, 1, 0, 0.5, -9.8);
}
function explode(p, at, hit) {
  scene.remove(p.mesh);
  const S = p.S;
  if (hit && hit.type === 'unit' && hit.u && hit.u.kind === 'veh') impactFx(at, 'metal', V3(0, 1, 0));
  blast(at, S.size, S.r, S.bl !== undefined ? S.bl : S.dmg * (hit && hit.type === 'unit' ? 0.4 : 1), p.owner, S.kind === 'ap' || S.kind === 'heat' ? 'blast' : S.kind);
  if (S.mega) {   // FAB-9000: a ring of secondary blasts, a mushroom of smoke and dust, the whole valley shakes
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + rand(-0.2, 0.2), d = rand(25, 75), q = V3(at.x + Math.cos(a) * d, 0, at.z + Math.sin(a) * d); q.y = heightAt(q.x, q.z); setTimeout(() => explosionFx(q, 4), rand(120, 900)); }
    if (typeof megaCloud === 'function') megaCloud(at);
    for (let i = 0; i < 6; i++) { const q = V3(at.x + rand(-40, 40), 0, at.z + rand(-40, 40)); q.y = heightAt(q.x, q.z); if (typeof addFire === 'function') addFire(scene, q, 3, 40); }
  }
  if (S.cluster) for (let i = 0; i < S.cluster; i++) { const a = rand(0, 6.28), d = rand(4, 34), q = V3(at.x + Math.cos(a) * d, 0, at.z + Math.sin(a) * d); q.y = heightAt(q.x, q.z); setTimeout(() => { explosionFx(q, 1.4); MP.q++; try { blast(q, 1.6, 9, 260, p.owner, 'blast'); } finally { MP.q--; } }, rand(80, 900)); }
  if (S.fire && typeof addFire === 'function') for (let i = 0; i < 5; i++) { const q = V3(at.x + rand(-12, 12), 0, at.z + rand(-12, 12)); q.y = heightAt(q.x, q.z); addFire(scene, q, 2, 25); }
}

// ======================= MINES & TRIPWIRES =======================
const TRAPS = [];
const wireMat = new THREE.LineBasicMaterial({ color: 0x9a9a8a, transparent: true, opacity: 0.55 });
function addTrap(kind, x, z, side, x2, z2) {
  const t = { kind, side, armed: true, pos: V3(x, heightAt(x, z), z) };
  if (kind === 'wire') {
    t.b = V3(x2, heightAt(x2, z2), z2); const g = new THREE.Group();
    for (const q of [t.pos, t.b]) { const st = part(g, CYL(0.015, 0.02, 0.45, 5), smat(0x6b4a2c), q.x, q.y + 0.2, q.z); }
    const gr = new THREE.SphereGeometry(0.05, 8, 6); gr.scale(1, 1.3, 1); part(g, gr, smat(0x3f4a2e), t.pos.x, t.pos.y + 0.48, t.pos.z);   // the F-1 tied to a stake
    const lg = new THREE.BufferGeometry().setFromPoints([V3(t.pos.x, t.pos.y + 0.15, t.pos.z), V3(t.b.x, t.b.y + 0.15, t.b.z)]);
    g.add(new THREE.Line(lg, wireMat)); t.mesh = g;
  } else { t.mesh = buildMine(kind); t.mesh.position.copy(t.pos); t.mesh.position.y -= kind === 'tm62' || kind === 'm15' ? 0.05 : 0.02; }
  scene.add(t.mesh); TRAPS.push(t); return t;
}
function triggerTrap(t, who) {
  if (!t.armed) return; t.armed = false; scene.remove(t.mesh);
  const at = V3().copy(t.pos).add(V3(0, 0.2, 0));
  if (t.kind === 'tm62') blast(at, 3.5, 7, 1400, t.owner || who, 'mine');
  else if (t.kind === 'pmn') blast(at, 1, 3, 160, t.owner || who);
  else blast(V3().copy(t.pos).lerp(t.b, 0.5).add(V3(0, 0.4, 0)), 1.2, 8, 200, t.owner || who);
}
function segDist2(p, a, b) { const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz; let t = l2 ? ((p.x - a.x) * abx + (p.z - a.z) * abz) / l2 : 0; t = clamp(t, 0, 1); const dx = a.x + abx * t - p.x, dz = a.z + abz * t - p.z; return dx * dx + dz * dz; }
function updateTraps() {
  for (const t of TRAPS) {
    if (!t.armed) continue;
    for (const u of UNITS) {
      if (!u.alive || u.inVeh || isAir(u) || u.cls === 'static') continue;
      if (t.kind === 'tm62' || t.kind === 'm15') { if (u.kind === 'veh' && u.pos.y - t.pos.y < 3 && Math.hypot(u.pos.x - t.pos.x, u.pos.z - t.pos.z) < 1.8) { triggerTrap(t, u); break; } }
      else if (u.kind !== 'man') continue;
      else if (t.kind === 'pmn') { if (Math.hypot(u.pos.x - t.pos.x, u.pos.z - t.pos.z) < 0.55) { triggerTrap(t, u); break; } }
      else if (segDist2(u.pos, t.pos, t.b) < 0.09 && !u.crouchSafe) { triggerTrap(t, u); break; }
    }
  }
}

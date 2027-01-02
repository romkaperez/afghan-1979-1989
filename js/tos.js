'use strict';
// ======================= TOS-1 "BURATINO" =======================
// A heavy flamethrower system, not artillery: thirty 220 mm rockets on the hull of a T-72, fired over open sights. The AI keeps to 400-3600 m; the player's rockets always go: nearer than 90 m they are laid at 90, at the sky at 3600. There is no map
// sight; the crosshair is the aim, and while the trigger is held the rockets go where it points. The rocket bursts into a cloud of fuel that
// burns as a ball of fire: no crater and hardly a splinter, but heat, and a pressure that runs round corners, into trenches and rooms.
// The same fire is given to the ODAB bombs (every blast of size 9). The box is thinly armoured: a loaded launcher that is killed burns whole.
const TOS = { n: 30, rate: 0.25, load: 2.5, wait: 8, min: 400, near0: 90, max: 3600, F: [], w: 0, mix: 0.3, ai: [5, 9], near: 85 };
const tosIs = u => !!(u && u.S && u.S.tos);
const TOS_T = {
  left: { ru: 'Ракет', uk: 'Ракет', en: 'Rockets' }, near: { ru: 'Близко: огонь может достать и тебя', uk: 'Близько: вогонь може дістати й тебе', en: 'Close: the fire may reach you too' },
  rel: { ru: 'заряжаем', uk: 'заряджаємо', en: 'loading' }, none: { ru: 'Ракет нет: стой на месте, экипаж заряжает', uk: 'Ракет немає: стій на місці, екіпаж заряджає', en: 'No rockets left: stand still, the crew is loading' },
  hint: { ru: 'Держи ЛКМ — ракеты по прицелу, до 3600 м · стоишь — экипаж заряжает · ПКМ — оптика · V камера', uk: 'Тримай ЛКМ — ракети по прицілу, до 3600 м · стоїш — екіпаж заряджає · ПКМ — оптика · V камера', en: 'Hold LMB — rockets where you aim, up to 3600 m · the crew loads while you stand · RMB — optics · V camera' },
};

// ---- the machine ----
function buildTOS1() {
  const root = new THREE.Group(), b = grp(root), G = M.green, D = M.greenD, K = M.black, S = M.steel;
  b.add(new THREE.Mesh(profileGeo([[3.25, 0.46], [3.35, 1.18], [1.3, 1.24], [-1.9, 1.22], [-3.42, 0.76], [-3.0, 0.44]], 2.16), G)); part(b, BOX(3.5, 0.05, 6.5), G, 0, 1.18, 0.05);
  amRun(b, 1.44, 6.5, 0.58, 0.375, 6, -2.15, 2.1, D, true, 3);
  for (const s of [-1, 1]) {
    part(b, BOX(0.03, 0.34, 6.3), M.rubber, s * 1.76, 1.0, 0.05); part(b, BOX(0.56, 0.05, 0.55), G, s * 1.46, 1.06, -3.28, -0.5);
    for (let i = 0; i < 4; i++) { const z = -1.5 + i * 1.12; part(b, BOX(0.54, 0.26, 1.05), G, s * 1.47, 1.33, z); for (const k of [-0.32, 0.32]) part(b, BOX(0.56, 0.02, 0.03), S, s * 1.47, 1.465, z + k); part(b, BOX(0.03, 0.06, 0.1), S, s * 1.75, 1.36, z); }
    part(b, BOX(0.28, 0.2, 0.08), M.light, s * 1.05, 1.02, -2.95); part(b, BOX(0.36, 0.03, 0.16), S, s * 1.05, 1.15, -2.96); barTo(b, [s * 0.98, 1.2, -2.2], [0, 1.27, -2.62], 0.03, D);
    part(b, BOX(0.24, 0.6, 0.34), D, s * 0.85, 0.72, 3.42); part(b, CYL(0.24, 0.27, 0.07, 16), D, s * 0.85, 0.4, 3.5);   // the jacks at the back: the hull stands on them when it fires
    part(b, new THREE.TorusGeometry(0.1, 0.028, 8, 16), S, s * 0.7, 0.8, -3.42);
  }
  part(b, CYL(0.3, 0.31, 0.06, 18), D, 0, 1.27, -1.95); for (const x of [-0.18, 0, 0.18]) part(b, BOX(0.14, 0.09, 0.06), M.glass, x, 1.25, -2.3);   // the driver
  for (let i = 0; i < 9; i++) part(b, BOX(1.9, 0.03, 0.06), K, 0, 1.25, 1.95 + i * 0.14); part(b, BOX(0.06, 0.24, 0.7), K, -1.77, 1.28, 2.3); tubeX(b, 0.11, 2.7, M.wood, 0, 0.98, 3.5, 10); part(b, BOX(0.18, 0.1, 0.05), DET.red, 1.3, 1.1, 3.38); part(b, BOX(0.18, 0.1, 0.05), DET.red, -1.3, 1.1, 3.38);
  bake(b);
  // the platform that turns: the commander's and the gunner's hatches in front, two cheeks behind that carry the box
  const turret = grp(root, 0, 1.24, 0.1); part(turret, CYL(1.12, 1.16, 0.14, 32), D, 0, 0.07, 0); part(turret, CYL(1.0, 1.06, 0.1, 32), S, 0, 0.01, 0);
  turret.add(new THREE.Mesh(amPrism([[-0.95, -1.35], [0.95, -1.35], [1.15, -0.7], [1.15, 0.2], [-1.15, 0.2], [-1.15, -0.7]], [[-0.8, -1.05], [0.8, -1.05], [0.98, -0.6], [0.98, 0.12], [-0.98, 0.12], [-0.98, -0.6]], 0.12, 0.42), G));
  amCupola(turret, D, 0.5, 0.36, -1.05, 0.28); part(turret, BOX(0.34, 0.24, 0.3), D, -0.5, 0.5, -0.98); part(turret, BOX(0.24, 0.13, 0.02), M.glass, -0.5, 0.52, -1.14);   // the gunner's sight with the range-finder
  for (const s of [-1, 1]) { part(turret, BOX(0.14, 0.44, 1.05), G, s * 1.12, 0.34, 1.3); part(turret, BOX(0.18, 0.14, 1.1), D, s * 1.12, 0.14, 1.3); part(turret, CYL(0.16, 0.16, 0.2, 18), S, s * 1.14, 0.45, 1.62, 0, 0, Math.PI / 2); barTo(turret, [s * 1.12, 0.2, 0.2], [s * 1.12, 0.48, 1.0], 0.05, D); amSmoke(turret, D, s * 1.02, 0.34, -1.0, s, 3); }
  part(turret, BOX(2.1, 0.16, 0.5), D, 0, 0.14, 1.55); part(turret, CYL(0.008, 0.012, 2.1, 5), K, -0.95, 1.4, 0.05); bake(turret);
  // the box: four rows of tubes, eight in a row and six in the top one, ribs across and plates at the sides
  const gun = grp(turret, 0, 0.45, 1.62), T = [], w = 0.3, h = 0.3, L = 3.7, z0 = 0.62, z1 = z0 - L, W = 8 * w, y0 = 0.02;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { if (r === 3 && (c === 0 || c === 7)) continue; T.push([(c - 3.5) * w, y0 + 0.15 + r * h]); }
  for (const [x, y] of T) { tubeZ(gun, 0.128, L, G, x, y, (z0 + z1) / 2, 14); tubeZ(gun, 0.14, 0.07, D, x, y, z1 + 0.05, 14); tubeZ(gun, 0.114, 0.012, K, x, y, z1 - 0.004, 14); tubeZ(gun, 0.114, 0.012, K, x, y, z0 + 0.004, 14); }
  for (let i = 0; i < 6; i++) { const z = z1 + 0.22 + i * (L - 0.44) / 5; part(gun, BOX(W + 0.1, 0.07, 0.1), D, 0, y0 - 0.02, z); part(gun, BOX(6 * w + 0.1, 0.05, 0.1), D, 0, y0 + 4 * h + 0.03, z); for (const s of [-1, 1]) { part(gun, BOX(0.06, 3 * h + 0.06, 0.1), D, s * (W / 2 + 0.03), y0 + 1.5 * h, z); part(gun, BOX(0.06, h, 0.1), D, s * (3 * w + 0.03), y0 + 3.5 * h, z); } }
  for (const s of [-1, 1]) { part(gun, BOX(0.03, 3 * h - 0.02, L - 0.5), G, s * (W / 2 + 0.055), y0 + 1.5 * h, (z0 + z1) / 2); part(gun, BOX(w, 0.03, L - 0.4), G, s * 3.5 * w, y0 + 3 * h + 0.02, (z0 + z1) / 2); part(gun, BOX(0.16, 0.18, L - 0.5), D, s * 0.8, y0 - 0.12, (z0 + z1) / 2); for (const z of [-2.2, -0.9]) part(gun, BOX(0.03, 0.05, 0.3), S, s * (W / 2 + 0.085), y0 + 0.5, z); }
  part(gun, BOX(6 * w, 0.02, L - 0.5), G, 0, y0 + 4 * h + 0.01, (z0 + z1) / 2); bake(gun);
  const tip = new THREE.ConeGeometry(0.105, 0.3, 16); tip.rotateX(-Math.PI / 2); const I = new THREE.InstancedMesh(tip, smat(0x8b8f84, 0.55), T.length), m4 = new THREE.Matrix4(); T.forEach(([x, y], i) => I.setMatrixAt(i, m4.makeTranslation(x, y, z1 - 0.1))); I.castShadow = false; I.frustumCulled = false; gun.add(I);   // the noses of the rockets: one less after every shot
  return { root, turret, gun, tosT: T, tosI: I, tosZ: z1 - 0.3, muz: mark(gun, 'muzzle', 0, 0.6, z1 - 0.3), half: V3(1.78, 1.45, 3.45), cy: 1.35, eye: V3(-0.5, 2.05, -2.0) };
}
// the box lifts as the rocket will fly
const tosTof = d => 0.55 + d / 290;
const tosArc = d => { const t = tosTof(d); return Math.atan2(4.9 * t, d / t); };
VSPEC.tos1 = { cls: 'ifv', arm: 2, hp: 700, build: buildTOS1, gun: 'arty', tos: true, arty: { p: 'r220', n: TOS.n, rate: TOS.rate, reload: 0, range: TOS.max, min: TOS.min, spread: 30, tof: 290, el: tosArc }, maxV: 14, acc: 3.2, turn: 0.58, tr: 0.95, snd: 1.15 };
PSPEC.r220 = { v: 0, g: 9.8, size: 9, r: 24, dmg: 1250, kind: 'blast', life: 30, trail: 1, fire: 0, tos: 1, mesh: () => { const g = new THREE.Group(), m = smat(0x8b8f84, 0.55); tubeZ(g, 0.11, 2.7, m, 0, 0, 0, 12); part(g, new THREE.ConeGeometry(0.11, 0.35, 12), m, 0, 0, -1.52, -Math.PI / 2); for (let i = 0; i < 4; i++) { const f = part(g, BOX(0.012, 0.3, 0.34), m, 0, 0, 1.2); f.rotation.z = i * Math.PI / 2; f.translateY(0.2); } return g; } };
PHP.r220 = 90; if (typeof ENG !== 'undefined') ENG.tos1 = ENG.t62; D2_NUM.tos1 = ['hull', 1.5, -0.4, 0.26, 3, D2_W];
{ const f = VSPEC.tos1.build; VSPEC.tos1.build = () => { const m = f(); try { return detApply('tos1', m); } catch (e) { console.error('detail tos1', e); return m; } }; }
VEH_CHOICE.sov.splice(VEH_CHOICE.sov.indexOf('grad') + 1, 0, 'tos1');
Object.assign(STR.ru, { veh_tos1: 'ТОС-1 «Буратино»' }); Object.assign(STR.uk, { veh_tos1: 'ТОС-1 «Буратіно»' }); Object.assign(STR.en, { veh_tos1: 'TOS-1 «Buratino» flamethrower' });

// ---- the salvo ----
const tosN = u => u.tosN ?? (u.tosN = TOS.n);
function tosShow(u) { const I = u.m && u.m.tosI, n = Math.floor(tosN(u)); if (I && I.count !== n) I.count = n; }
function tosAim(u) {   // where the crosshair of the player rests
  const d = V3(0, 0, -1).applyEuler(camera.rotation), r = castRay(camera.position, d, TOS.max + 400, u); const p = camera.position.clone().addScaledVector(d, r ? r.t : TOS.max + 400), D = tosDist(u, p);
  if (r && D >= TOS.near0 && D <= TOS.max) return p; const h = Math.hypot(d.x, d.z) || 1, k = D > TOS.max || !r ? TOS.max : TOS.near0; p.x = u.pos.x + d.x / h * k; p.z = u.pos.z + d.z / h * k; p.y = heightAt(p.x, p.z); return p;   // the trigger always gives fire
}
const tosDist = (u, p) => Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
const tosOwn = (u, p) => UNITS.some(f => f.alive && f.side === u.side && f !== u && !isAir(f) && !f.inVeh && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < TOS.near);
{ const f = artyFire; artyFire = function (u, T) {
  if (!tosIs(u)) return f(u, T); if (u.salvo > 0 || u.reload > 0) return false; if (tosN(u) < 1) { if (u === PL.veh) HUD.msg(Lx(TOS_T.none)); return false; } const d = tosDist(u, T), me = u === PL.veh;
  if (!me && (d < TOS.min || d > TOS.max || tosOwn(u, T))) return false; if (me && d < 130) HUD.msg(Lx(TOS_T.near));   // the fire spares nobody: the crew waits while its own men are there
  u.salvo = me ? Math.floor(tosN(u)) : Math.min(Math.floor(tosN(u)), Math.round(rand(...TOS.ai))); u.salvoT = me ? 0 : 0.8; u.salvoAt = T.clone(); u.artyShots = (u.artyShots || 0) + 1; u.reload = 0.5; return u.salvo > 0;
}; }
{ const f = artyStep; artyStep = function (u, dt) {
  if (!tosIs(u)) return f(u, dt); if (!u.alive) return; tosShow(u);
  if (!(u.salvo > 0) && u === PL.veh && MOUSE.l && PL.artyHeld && u.reload <= 0 && tosN(u) >= 1 && GAME.state === 'play') artyFire(u, tosAim(u));   // pressed again a moment too early: it goes on as soon as it can
  if (!(u.salvo > 0)) {   // the crew loads one rocket after another while the machine stands and does not fire
    u.tosW = Math.abs(u.speed || 0) > 1 ? 0 : (u.tosW || 0) + dt; u.tosL = u.tosW > TOS.wait && tosN(u) < TOS.n && !!(u.crew || u.player); if (u.tosL) u.tosN = Math.min(TOS.n, u.tosN + dt / TOS.load); return;
  }
  u.tosW = 0; u.tosL = false; const me = u === PL.veh, A = u.S.arty;
  if (me && !MOUSE.l) { u.salvo = 0; u.reload = 0.4; return; } if ((u.salvoT -= dt) > 0) return;
  if (me) u.salvoAt = tosAim(u);
  u.salvoT = TOS.rate; u.salvo--; u.tosN = Math.floor(tosN(u)) - 1; const i = u.tosN, q = u.m.tosT[clamp(Math.round(i), 0, TOS.n - 1)], T = u.salvoAt, d = tosDist(u, T), e = 7 + d * 0.011, tx = T.x + rand(-1, 1) * e, tz = T.z + rand(-1, 1) * e * 1.2, ty = Math.max(heightAt(tx, tz), T.y - 0.3);
  u.m.muz.position.set(q[0], q[1], u.m.tosZ); u.m.muz.updateWorldMatrix(true, false); const o = muzzleWorld(u).clone(), l = Math.hypot(tx - o.x, tz - o.z), t = tosTof(l), v = V3((tx - o.x) / t, (ty - o.y) / t + 4.9 * t, (tz - o.z) / t);
  launch(A.p, o, v, u); const n = v.clone().normalize(); muzzleFx(o, n, true); SND.shot(o, 'big'); u.recoil = 0.3; if (me) CAM.shake = Math.max(CAM.shake, 0.35);
  const Q = fxCut(), bx = o.x - n.x * 4.4, by = o.y - n.y * 4.4, bz = o.z - n.z * 4.4; for (let k = 0; k < 3; k++) flame(bx, by, bz, -n.x * rand(14, 30), rand(-1, 1.5), -n.z * rand(14, 30), rand(0.2, 0.4), 0.5, 1.9, 1, 0, 0.35, 1, 0, 5, -0.5);   // the motor blows out behind the box
  for (let k = 0; k < 6 * Q; k++) SMOKE.add(bx, by - 0.6, bz, -n.x * rand(5, 20) + rand(-3, 3), rand(0, 2), -n.z * rand(5, 20) + rand(-3, 3), rand(3, 7), 1.2, rand(5, 9), 0xb7a88e, 0xd2c8b4, 0.5, 0, 1.3, -0.08);
  if (u.salvo <= 0) { u.reload = me ? 0.5 : rand(9, 16) / DIFF.acc; }
}; }
{ const f = playerKey; playerKey = function (code) {
  const u = PL.veh; if (GAME.state !== 'play' || !tosIs(u) || PL.ride) return f(code);
  if (code === 'KeyM') return;   // no map sight: M is the plain map (KEY.KeyM)
  return f(code);
}; }
{ const h = tkHud; tkHud = function (u) { return tosIs(u) ? `<br>${Lx(TOS_T.left)} ${Math.floor(tosN(u))}/${TOS.n}${u.tosL ? ' · ' + Lx(TOS_T.rel) : ''}` : h(u); }; }

// ---- the crew of the AI ----
// It goes forward with the armour until it has an enemy in its own sight, halts and burns him; it does not shell from behind the hills
const TOS_DRV = Object.assign({}, VSPEC.tos1, { arty: null, gun: null });
function tosSee(u) {
  let best = null, bs = 0; const o = V3(u.pos.x, u.pos.y + 2.8, u.pos.z);
  const L = UNITS.filter(t => t.alive && enemyOf(u, t) && !isAir(t) && !t.inVeh && !(t.kind === 'veh' && !t.crew && !t.player)), C = L.map(t => [t, tosDist(u, t.pos)]).filter(q => q[1] > TOS.min + 20 && q[1] < 2200); C.sort(() => Math.random() - 0.5);
  for (const [t] of C.slice(0, 10)) { let s = 0; for (const e of L) if (Math.hypot(e.pos.x - t.pos.x, e.pos.z - t.pos.z) < 35) s += e.kind === 'veh' ? 2 : e.cls === 'static' ? 1.5 : 1; if (s <= bs || tosOwn(u, t.pos) || !losClear(o, V3().copy(unitCenter(t, V3())).add(V3(0, 0.5, 0)))) continue; bs = s; best = t; }
  return best;
}
{ const f = artyAI; artyAI = function (u, dt) {
  if (!tosIs(u)) return f(u, dt); const A = u.ai; if (!u.crew) { u.tosStop = false; return; } if (u.salvo > 0) return;
  if ((A.at = (A.at ?? rand(4, 10)) - dt) > 0) { if (A.tosT) tosLay(u, A.tosT, dt); return; } A.at = rand(1.5, 2.5); const t = tosN(u) < TOS.ai[0] ? null : tosSee(u); A.tosT = t ? t.pos.clone() : null; u.tosStop = !!t; if (!t) return;
  if (u.reload > 0 || Math.abs(u.speed || 0) > 0.8) return; const e = 14 / DIFF.acc, T = V3(t.pos.x + rand(-e, e), 0, t.pos.z + rand(-e, e)); T.y = heightAt(T.x, T.z); if (tosLay(u, T, 9)) { A.tosT = T; artyFire(u, T); }
}; }
function tosLay(u, T, dt) {   // true: the box looks that way
  const w = wrapA(Math.atan2(-(T.x - u.pos.x), -(T.z - u.pos.z)) - u.yaw), r = u.m.turret.rotation, off = Math.abs(wrapA(w - r.y)); if (dt < 5) { const k = Math.min(1, dt * 1.2); r.y = angLerp(r.y, w, k); u.m.gun.rotation.x = lerp(u.m.gun.rotation.x, tosArc(tosDist(u, T)), k); } return off < 0.12;
}
{ const f = updateVeh; updateVeh = function (u, dt) {
  if (!tosIs(u) || u.player || u.mirror || u.remote || !u.alive || !u.crew) return f(u, dt);
  if (!u.ai.path) orderUnit(u); if (u.tosStop || u.salvo > 0 || tosN(u) < TOS.ai[0]) return f(u, dt);
  artyStep(u, dt); artyAI(u, dt); const S = u.S; u.S = TOS_DRV; try { f(u, dt); } finally { u.S = S; } if (!u.ai.tosT) { const r = u.m.turret.rotation, k = Math.min(1, dt); r.y = angLerp(r.y, 0, k); u.m.gun.rotation.x = lerp(u.m.gun.rotation.x, 0, k); }
}; }
{ const f = orderUnit; orderUnit = function (u) { if (!tosIs(u)) return f(u); const S = u.S; u.S = TOS_DRV; try { return f(u); } finally { u.S = S; } }; }

// ---- the ball of fire ----
// A pale cloud of fuel for a tenth of a second, then it burns from the middle out: a ball that swells, turns over itself and climbs on a dark stem,
// a skirt of flame that runs along the ground, and a thin black cloud at the end. No jets of earth and no flying stones.
function tosBall(p, air) {
  const c = V3().copy(p), g = air ? p.y - 60 : Math.max(heightAt(p.x, p.z), waterAt(p.x, p.z)); c.y = Math.max(p.y, g + 1.5); TOS.F.push({ c, g, t: 0, s: 0, low: c.y - g < 12, k: (TOS.w ? 0.95 : 1.25) * rand(0.9, 1.1), n: 0 }); if (TOS.F.length > 24) TOS.F.shift();
  const Q = fxCut(); for (let i = 0; i < 12 * Q; i++) { const a = rand(0, 6.28), v = rand(20, 65); SMOKE.add(c.x, c.y, c.z, Math.cos(a) * v, rand(2, 22), Math.sin(a) * v, rand(0.25, 0.4), 1.2, 7, 0xd9d6cc, 0xeeeae0, 0.35, 0, 5, 0); }
  BW.W = TOS.w; blastWave(p, 9);
}
function tosTick(dt) {
  for (let i = TOS.F.length - 1; i >= 0; i--) {
    const b = TOS.F[i], c = b.c, k = b.k; b.t += dt; const d = camera.position.distanceTo(c), Q = fxCut() * (d > 1200 ? 0.45 : d > 500 ? 0.7 : 1) * (TOS.F.length > 6 ? 0.6 : 1), B = 1 + (1 - Math.min(1, Q)) * 0.35;
    if (b.s === 0 && b.t > 0.1) {   // it takes fire
      b.s = 1; const g1 = 1 / TOS.F.length; flashLight(V3(c.x, c.y + 5, c.z), 20 * g1, 120, 1.3); FIRE.add(c.x, c.y + 3 * k, c.z, 0, 2, 0, 0.14, 22 * k, 36 * k, 0xfff2cc, 0xffa040, 0.95 * Math.sqrt(g1), 0); FIRE.add(c.x, c.y + 6 * k, c.z, 0, 4, 0, 1.5, 40 * k, 64 * k, 0xff7a24, 0x6a1802, 0.26 * g1, 0);
      for (let j = 0, n = 46 * Q; j < n; j++) { const a = rand(0, 6.28), u = b.low ? rand(-0.05, 1) : rand(-1, 1), h = Math.sqrt(1 - u * u), v = rand(18, 44) * k; flame(c.x + Math.cos(a) * h * 1.5, c.y + u * 1.5, c.z + Math.sin(a) * h * 1.5, Math.cos(a) * h * v, u * v * 0.85 + 2, Math.sin(a) * h * v, rand(2.1, 3.4), rand(4, 6) * B, rand(10, 15) * k * B, rand(0.68, 0.95), rand(0.05, 0.15), rand(0.07, 0.13), 1, 0.1, 2.3, -7); }
      if (b.low) for (let j = 0, n = 26 * Q; j < n; j++) { const a = j / n * 6.283 + rand(-0.1, 0.1), v = rand(40, 62) * k, x = c.x + Math.cos(a) * 2, z = c.z + Math.sin(a) * 2; flame(x, b.g + 1, z, Math.cos(a) * v, rand(0, 2), Math.sin(a) * v, rand(0.9, 1.6), 1.8 * B, rand(5, 8) * k * B, 0.8, 0, 0.16, 1, 0, 2.6, -2.5); }   // the skirt
    }
    if (b.s === 1) {   // the middle goes on burning and climbs
      b.n += dt * 26 * Q; while (b.n > 1 && b.t < 1.35) { b.n--; const a = rand(0, 6.28), r = rand(0, 9) * k, y = c.y + 3 + b.t * 9; flame(c.x + Math.cos(a) * r, y, c.z + Math.sin(a) * r, Math.cos(a) * rand(1, 5), rand(9, 16), Math.sin(a) * rand(1, 5), rand(1.5, 2.6), rand(5, 7) * B, rand(10, 15) * k * B, rand(0.65, 0.92), rand(0, 0.1), rand(0.06, 0.12), 1, 0.05, 0.9, -1.5); }
      if (b.t > 1.35) {
        b.s = 2; for (let j = 0, n = 16 * Q; j < n; j++) { const a = rand(0, 6.28), r = rand(2, 9) * k; SMOKE.add(c.x + Math.cos(a) * r, c.y + rand(9, 18) * k, c.z + Math.sin(a) * r, Math.cos(a) * 1.5 + 0.8, rand(3, 6), Math.sin(a) * 1.5, rand(7, 13), rand(6, 9), rand(14, 20), 0x1d1916, 0x59524a, 0.5, 0, 0.35, -0.1); }
        if (b.low) for (let j = 0, n = 9 * Q; j < n; j++) SMOKE.add(c.x + rand(-2, 2), c.y + rand(0, 9), c.z + rand(-2, 2), rand(-0.5, 1), rand(3, 7), rand(-0.5, 0.5), rand(5, 9), 3, rand(7, 11), 0x2a2420, 0x6b6257, 0.42, 0, 0.5, -0.1);
      }
    }
    if (b.s === 2) { TOS.F.splice(i, 1); if (b.low) { scorch(V3(c.x, b.g, c.z), 9 * k); if (FIRES.length < 26) for (let j = 0; j < 2; j++) { const q = V3(c.x + rand(-8, 8), 0, c.z + rand(-8, 8)); q.y = heightAt(q.x, q.z); if (waterAt(q.x, q.z) < q.y) addFire(scene, q, rand(1, 1.8), rand(9, 18)); } } }
  }
}
{ const f = explosionFx; explosionFx = function (p, size, air = false) { return size === 9 ? tosBall(p, air) : f(p, size, air); }; }
{ const f = updateProjectiles; updateProjectiles = function (dt) { f(dt); if (TOS.F.length) tosTick(dt); if (TOS.q && TOS.q.length) tosBurn(dt); }; }
// the wave goes where splinters do not: round the corner, down into the trench, through the door
{ const f = blast; blast = function (p, size, radius, dmg, from, kind = 'blast') {
  if (size !== 9) return f(p, size, radius, dmg, from, kind); TOS.w = radius < 30 ? 90 : 0; if (!(dmg > 50)) return f(p, size, radius, dmg, from, kind); const c = V3(p.x, p.y + 0.6, p.z), R = Math.min(18, radius * 0.7), L = []; for (const u of UNITS) { if (!u.alive || u.kind !== 'man' || u.inVeh) continue; const e = unitCenter(u, V3()), d = e.distanceTo(c); if (d < R && d > 2 && !losClear(c, e)) L.push([u, d, e]); }
  const r = f(p, size, radius, dmg, from, kind); for (const [u, d, e] of L) if (u.alive) damage(u, 260 * (1 - d / R) ** 1.2, 'blast', from, 'body', e.sub(c).normalize()); return r;
}; }
// a loaded launcher goes up with everything that is in it
{ const f = kill; kill = function (u, from, kind) { const was = u.alive, n = tosIs(u) ? tosN(u) : 0, r = f(u, from, kind); if (was && !u.alive && n >= 1 && !u.mirror && !u.remote) { (TOS.q || (TOS.q = [])).push({ u, from, n: Math.min(5, Math.ceil(n / 5)), t: 0.5 }); u.tosN = 0; } if (!u.alive && tosIs(u)) tosShow(u); return r; }; }
function tosBurn(dt) { for (const q of TOS.q) if ((q.t -= dt) <= 0) { q.n--; q.t = rand(0.3, 0.9); const e = q.u.pos; blast(V3(e.x + rand(-5, 5), e.y + 2.5, e.z + rand(-5, 5)), 9, 20, 900, q.from, 'blast'); } TOS.q = TOS.q.filter(q => q.n > 0); }
{ const f = clearWorld; clearWorld = function () { f(); TOS.F.length = 0; TOS.q = null; }; }

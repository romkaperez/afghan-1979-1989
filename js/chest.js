'use strict';
// ======================= THE FOOD CHEST =======================
// One stands at each base and at every point (there it serves whoever holds the point), with a store of rations. E lifts it (you walk slower and your hands are full), E sets it down: in a
// dugout, for one. Getting into a vehicle you take it along. F takes a ration out of it. Where it belongs it fills up again.
const CH = { m: null, list: [], held: null, max: 12, slow: 0.65, t: 0, fill: 45 };
const CH_MAT = { box: new THREE.MeshStandardMaterial({ map: MAT.wood.map, color: new THREE.Color(0x5a6638).convertSRGBToLinear(), roughness: 0.9 }), tin: smat(0x34382c, 0.5), txt: null };
function chModel() {
  const g = new THREE.Group(), a = 0.84, h = 0.42, d = 0.5;
  part(g, BOX(a, h, d), CH_MAT.box, 0, h / 2, 0); part(g, BOX(a + 0.04, 0.07, d + 0.04), CH_MAT.box, 0, h + 0.035, 0);
  for (const x of [-0.28, 0.28]) { part(g, BOX(0.05, h + 0.09, d + 0.055), CH_MAT.tin, x, h / 2 + 0.04, 0); part(g, BOX(0.09, 0.09, 0.03), CH_MAT.tin, x, h - 0.02, d / 2 + 0.03); }
  for (const s of [-1, 1]) { const r = new THREE.TorusGeometry(0.085, 0.013, 5, 12, Math.PI); r.rotateZ(Math.PI); r.rotateY(Math.PI / 2); part(g, r, MAT.wood, s * (a / 2 + 0.015), h * 0.72, 0); }
  if (!CH_MAT.txt) CH_MAT.txt = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 64, c => { c.clearRect(0, 0, 128, 64); c.fillStyle = 'rgba(236,228,200,.9)'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText('FOOD', 64, 46); }) });
  for (const s of [0, Math.PI]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), CH_MAT.txt); o.position.set(0, h * 0.48, (s ? -1 : 1) * (d / 2 + 0.004)); o.rotation.y = s; g.add(o); }
  g.traverse(o => { if (o.isMesh && o.material !== CH_MAT.txt) o.castShadow = o.receiveShadow = true; }); return g;
}
function chHome(b) {   // a clear place near the middle of the base, the same for every player
  for (let r = 5; r < 60; r += 2.5) for (let i = 0; i < 12; i++) {
    const x = b.x + Math.cos(i * 0.524) * r, z = b.z + Math.sin(i * 0.524) * r, p = V3(x, groundH(x, z), z);
    if (waterAt(x, z) > p.y - 0.3 || Math.abs(x - roadX(z)) < 6 || normalAt(x, z, _v1).y < 0.93 || collideCircle(p, 1.1)) continue; return { x, z };
  }
  return { x: b.x, z: b.z };
}
function chPut(C, x, y, z, yaw) { C.x = x; C.y = y; C.z = z; C.yaw = yaw; C.away = false; C.g.visible = true; C.g.position.set(x, y, z); C.g.rotation.set(0, yaw, 0); }
function chStart() {
  for (const C of CH.list) scene.remove(C.g); CH.list = []; CH.held = null; CH.m = MISSION; if (!MISSION || !MAP || !MAP.bases) return;
  const add = (id, side, b, pt) => { const h = chHome(b), C = { id, side, pt, food: CH.max, home: h, g: chModel(), away: false, seen: 0, ft: 0 }; scene.add(C.g); CH.list.push(C); chPut(C, h.x, groundH(h.x, h.z), h.z, 0.4); };
  for (const side of ['sov', 'muj']) if (MAP.bases[side]) add(side, side, MAP.bases[side], null);
  (MISSION.pts || []).forEach((p, i) => add('p' + i, p.owner, p, p));
}
const chAt = C => Math.hypot(C.x - C.home.x, C.z - C.home.z) < 70;   // still where it belongs
const chNear = () => {
  const B = PL.body; if (!B || !B.alive || CH.held || PL.veh || PL.ride || PL.armor) return null; let q = null, bd = 1.9;
  for (const C of CH.list) if (C.side === PL.side && !C.away && Math.abs(C.y - B.pos.y) < 1.5) { const d = Math.hypot(C.x - B.pos.x, C.z - B.pos.z); if (d < bd) { bd = d; q = C; } } return q;
};
function chLift(C) { CH.held = C; PL.spdK = (PL.spdK || 1) * CH.slow; PL.zoom = false; VIEW.root.visible = false; SND.clank(PL.body.pos); HUD.msg(tr('chLift')); chSend(C); }
function chDrop(quiet) {
  const C = CH.held, B = PL.body; if (!C) return false; const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw);
  const y0 = B.pos.y, q = V3(B.pos.x + fx * chReach(B, fx, fz), y0, B.pos.z + fz * chReach(B, fx, fz)); let y = pitGround(q.x, q.z, y0);
  if (!quiet && waterAt(q.x, q.z) - y > 0.4) { HUD.msg(tr('chWet')); return true; }
  if (Math.abs(y - y0) > 0.7) { q.copy(B.pos); y = pitGround(q.x, q.z, y0); }
  CH.held = null; PL.spdK = (PL.spdK || 1) / CH.slow; if (!PL.veh && !PL.ride) VIEW.root.visible = true; chPut(C, q.x, y, q.z, PL.yaw); if (!quiet) { SND.clank(B.pos); HUD.msg(tr('chDown')); } chSend(C); return true;
}
function chReach(B, fx, fz) { const w = rayBld(V3(B.pos.x, B.pos.y + 0.6, B.pos.z), V3(fx, 0, fz), 1.1); return Math.max(0.15, Math.min(0.72, tnGap(B.pos, fx, fz, 1.1) - 0.36, w ? w.t - 0.36 : 1)); }
function chFrame(dt) {
  const B = PL.body, C = CH.held; if (!C || !B) return;
  if (!B.alive) { chDrop(true); return; }
  const foot = !PL.veh && !PL.ride; C.g.visible = foot; if (!foot) { C.x = B.pos.x; C.z = B.pos.z; C.y = B.pos.y; }
  else {   // in both hands before you
    PL.switchT = Math.max(PL.switchT || 0, 0.2); PL.zoom = false; VIEW.root.visible = false; const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw), r = chReach(B, fx, fz);
    C.x = B.pos.x + fx * r; C.z = B.pos.z + fz * r; C.y = B.pos.y + (PL.eyeH || 1.62) - 0.98 + Math.sin((PL.bob || 0) * 2) * 0.015; C.yaw = PL.yaw; C.g.position.set(C.x, C.y, C.z); C.g.rotation.set(0, PL.yaw, 0);
  }
}
const _chPlayer = updatePlayer; updatePlayer = function (dt) { _chPlayer(dt); chFrame(dt); };
const _chMis = updateMission;
updateMission = function (dt) {
  if (CH.m !== MISSION) chStart(); _chMis(dt);
  for (const C of CH.list) {
    if (!C.away && CH.held !== C) { if (C.pt && chAt(C)) C.side = C.pt.owner; C.g.visible = Math.hypot(C.x - camera.position.x, C.z - camera.position.z) < 220; }   // the point is taken: so is its chest
    if (!C.away && CH.held !== C && !MP.client && C.food < CH.max && chAt(C) && (C.ft += dt) > CH.fill) { C.ft = 0; C.food++; chSend(C); }
    if (C.away && !MP.client && MISSION.t - C.seen > 20) { chPut(C, C.home.x, groundH(C.home.x, C.home.z), C.home.z, 0.4); chSend(C); }   // whoever carried it has left the game
  }
  if (CH.held && (CH.t -= dt) <= 0) { CH.t = 4; chSend(CH.held); }
};
const _chSpawn = spawnPlayer;
spawnPlayer = function (...a) { if (CH.held && PL.body) chDrop(true); CH.held = null; return _chSpawn(...a); };
const _chKey = playerKey;
playerKey = function (code) {
  if (GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !PL.ride && !PL.armor) {
    if (CH.held) { const n = code === 'KeyE' ? nearestUse() : null; if (code === 'KeyE' && !(n && n.kind === 'veh')) { chDrop(); return; } if (/^Digit|^Key[RGBN]$/.test(code)) { HUD.msg(tr('chHands')); return; } }
    else { const C = code === 'KeyE' || code === 'KeyF' ? chNear() : null;
      if (C && code === 'KeyE') { chLift(C); return; }
      if (C) { if (C.food <= 0) HUD.msg(tr('chEmpty')); else if (PL.food >= RATION_MAX) HUD.msg(tr('foodFull')); else { C.food--; PL.food++; SND.click(); HUD.msg(tr('foodGot').replace('%', PL.food)); chSend(C); } return; } }
  }
  return _chKey(code);
};
const _chPrompt = supPrompt;
supPrompt = function (p) {
  if (CH.held && !PL.veh && !PL.ride) { const n = nearestUse(); return n && n.kind === 'veh' ? 'E — ' + tr('chLoad') + ' ' + tr('veh_' + n.u.type) : 'E — ' + tr('chSet'); }
  const C = chNear(); return C ? tr('chName') + ' (' + C.food + '): E — ' + tr('chTake') + ' · F — ' + tr('supFood') : _chPrompt(p);
};
const _chMap = warDrawMap;
warDrawMap = function (x, P, scale, R, big) {
  _chMap(x, P, scale, R, big); for (const C of CH.list) {
    if (C.side !== PL.side || CH.held === C || C.away) continue; const a = (C.x - P.x) * scale, b = (C.z - P.z) * scale;
    x.fillStyle = '#c98f45'; x.strokeStyle = '#fff'; x.lineWidth = 1; x.fillRect(a - 4, b - 3, 8, 6); x.strokeRect(a - 4, b - 3, 8, 6);
  }
};
// ---- the network: where it stands, what is left in it, whether somebody carries it ----
const chEv = C => ['ch', C.id, +C.x.toFixed(2), +C.y.toFixed(2), +C.z.toFixed(2), +C.yaw.toFixed(2), C.food, CH.held === C || C.away ? 1 : 0, C.side];
function chSend(C) { if (typeof netLive === 'function' && netLive()) NET.ev.push(chEv(C)); }
function chNet(c, e) {
  if (CH.m !== MISSION) chStart(); const C = CH.list.find(q => q.id === e[1]); if (!C || ![e[2], e[3], e[4], e[5], e[6]].every(Number.isFinite)) return;
  C.food = clamp(e[6] | 0, 0, CH.max); C.seen = MISSION.t; if (C.pt && (e[8] === 'sov' || e[8] === 'muj')) C.side = e[8]; if (CH.held !== C) { chPut(C, e[2], e[3], e[4], e[5]); if (e[7]) { C.away = true; C.g.visible = false; } } if (c) NET.rel.push([c, e]);
}

Object.assign(NUKE_STR.ru, { chName: 'Сундук с едой', chTake: 'взять в руки', chSet: 'поставить сундук', chLoad: 'с сундуком в', chLift: 'Несёшь сундук: идёшь медленнее, руки заняты', chDown: 'Сундук стоит. F — взять сухпай', chEmpty: 'Сундук пуст: на базе он пополнится', chHands: 'Руки заняты сундуком. E — поставить', chWet: 'В воду сундук не ставь' });
Object.assign(NUKE_STR.uk, { chName: 'Скриня з їжею', chTake: 'взяти в руки', chSet: 'поставити скриню', chLoad: 'зі скринею в', chLift: 'Несеш скриню: йдеш повільніше, руки зайняті', chDown: 'Скриня стоїть. F — взяти сухпай', chEmpty: 'Скриня порожня: на базі вона поповниться', chHands: 'Руки зайняті скринею. E — поставити', chWet: 'У воду скриню не став' });
Object.assign(NUKE_STR.en, { chName: 'Food chest', chTake: 'lift', chSet: 'set the chest down', chLoad: 'with the chest into the', chLift: 'Carrying the chest: you walk slower, your hands are full', chDown: 'The chest is down. F — take a ration', chEmpty: 'The chest is empty: it fills up at the base', chHands: 'Your hands are full. E — set the chest down', chWet: 'Not into the water' });

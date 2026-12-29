'use strict';
// ======================= SUPPLIES: RATIONS, SUPPLY TRUCKS, VEHICLES UNDER A HELICOPTER =======================
// Y on foot: a menu, then the place on the map. A ZIL with provisions (rations; it feeds the soldiers round it), a ZIL with
// ammunition (F beside it fills everything you carry, from a vehicle its missiles), or a helicopter that brings a car or a
// gun on a sling, sets it down and flies home. 9 eats a ration: health comes back, and you run faster for two minutes.
const SUP = { open: false, t: 0, pick: 0, list: [], slings: [], ropes: [], cd: { zilf: 0, zila: 0, lift: 0 }, healT: 0, hintT: 0 };
const SUP_CD = { zilf: 120, zila: 120, lift: 150 }, SUP_WAIT = 240, SUP_STOCK = 12, RATION_MAX = 3, SUP_ROPE = 9;
const SUP_LIFT = { sov: ['uaz', 'zu23', 'd30'], muj: ['jeep', 'dshk', 'm101'] };

// ---- the loads: printed boxes, crates, sacks ----
const supTex = (bg, ink, lines, wood) => { const t = canvasTex(256, 128, (c, w, h) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (wood) { for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, y + 2, w, 2); } for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(0,0,0,${0.04 + (i * 37 % 10) / 100})`; c.fillRect(i * 53 % w, i * 29 % h, 30 + i * 17 % 60, 1); } c.fillStyle = '#2a2a26'; for (const x of [14, w - 26]) c.fillRect(x, 0, 12, h); }
  else { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, h * 0.49, w, 2); c.fillStyle = 'rgba(220,205,160,.35)'; c.fillRect(w * 0.44, 0, w * 0.12, h); }
  c.fillStyle = ink; c.textAlign = 'center'; lines.forEach(([s, z], i) => { c.font = `bold ${z}px "Arial Narrow",Arial,sans-serif`; c.fillText(s, w / 2, h * (i + 1) / (lines.length + 1) + z * 0.36, w * 0.76); });
}); t.encoding = THREE.sRGBEncoding; return t; };
const supMats = {};
const supMat = k => supMats[k] || (supMats[k] = new THREE.MeshStandardMaterial({ roughness: 0.9, map:
  k === 'ration' ? supTex('#6e7448', '#23251a', [['СУХОЙ ПАЁК', 34], ['ЭТАЛОН № 1', 20], ['МО СССР', 18]]) : k === 'card' ? supTex('#a98a5c', '#3d2c18', [['КОНСЕРВЫ', 32], ['ТУШЁНКА · 48 БАНОК', 19]])
    : k === 'bread' ? supTex('#9b7443', '#3a2612', [['ХЛЕБ', 40]], true) : k === 'rpg' ? supTex('#59603a', '#d8d2a6', [['ПГ-7В', 36], ['ОСТОРОЖНО', 20]], true) : supTex('#4c5634', '#d8d2a6', [['5,45 ПС', 34], ['2160 ШТ. · БРУТТО 39 КГ', 17]], true) }));
function supTruck(food) {   // true: provisions, false: ammunition, 'warm': the stove, clothes and tea of the winter supplies (cold.js)
  const m = buildZIL('open'), b = m.root.children[0], box = (w, h, d, k, x, y, z, ry = 0) => part(b, BOX(w, h, d), supMat(k), x, y, z, 0, ry, 0), box2 = (w, h, d, m_, x, y, z, ry) => part(b, BOX(w, h, d), m_, x, y, z, 0, ry, 0);
  for (const s of [-1, 1]) { for (const y of [1.82, 2.04]) part(b, BOX(0.05, 0.16, 4.05), M.greenD, s * 1.2, y, 1.6); for (let i = 0; i < 5; i++) part(b, BOX(0.06, 0.55, 0.08), M.steel, s * 1.2, 1.9, -0.35 + i * 0.97); }
  for (const y of [1.82, 2.04]) part(b, BOX(2.4, 0.16, 0.05), M.greenD, 0, y, -0.42);
  for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(1.2, 0.022, 6, 18, Math.PI); g.scale(1, 0.62, 1); part(b, g, M.steel, 0, 2.15, -0.35 + i * 1.3); }   // bare hoops: the load is open to see
  for (const s of [-1, 1]) part(b, BOX(0.05, 0.04, 3.95), M.steel, s * 0.6, 2.8, 1.6);
  if (food === 'warm') {
    const iron = smat(0x2b2a28, 0.6), glow = new THREE.MeshBasicMaterial({ color: 0xff8a30 }), quilt = smat(0x6d6a48, 1), felt = smat(0x55524c, 1), fur = smat(0xd9cdb2, 1);
    part(b, CYL(0.27, 0.27, 0.7, 16), iron, 0.75, 2.15, 0.1); part(b, CYL(0.3, 0.3, 0.05, 16), iron, 0.75, 2.52, 0.1); part(b, CYL(0.065, 0.065, 1.25, 10), iron, 0.75, 3.12, 0.1); part(b, CYL(0.12, 0.05, 0.08, 10), iron, 0.75, 3.76, 0.1);   // the stove and its pipe
    for (const [x, ry] of [[1.02, Math.PI / 2], [0.75, 0]]) part(b, BOX(0.2, 0.16, 0.03), glow, x, 2.05, ry ? 0.1 : 0.37, 0, ry, 0); for (const s of [-1, 1]) part(b, BOX(0.05, 0.12, 0.05), iron, 0.75 + s * 0.2, 1.8, 0.1);
    part(b, CYL(0.13, 0.15, 0.2, 14), M.silver, 0.75, 2.64, 0.1); part(b, CYL(0.02, 0.03, 0.14, 8), M.silver, 0.92, 2.68, 0.1, 0, 0, -0.8);   // the kettle
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5 - i % 2; j++) box2(0.62, 0.13, 0.5, j % 4 === 3 ? fur : quilt, -0.8 + i * 0.02, 1.86 + j * 0.135, 0.0 + i * 0.6, (i + j) % 3 * 0.06);   // padded jackets in piles
    for (let i = 0; i < 6; i++) { const x = 0.35 + (i % 3) * 0.3, z = 1.25 + Math.floor(i / 3) * 0.4; for (const s of [-1, 1]) { part(b, CYL(0.06, 0.07, 0.36, 10), felt, x + s * 0.065, 1.98, z); part(b, BOX(0.11, 0.09, 0.24), felt, x + s * 0.065, 1.83, z + 0.07); } }   // felt boots
    for (let i = 0; i < 12; i++) part(b, CYL(0.07, 0.075, 1.0, 8), M.wood, -0.75 + (i % 6) * 0.29, 1.86 + Math.floor(i / 6) * 0.15, 2.9, Math.PI / 2);   // firewood
    for (const x of [-0.2, 0.2]) { part(b, CYL(0.17, 0.17, 0.5, 16), M.green, x, 1.98, 2.0); part(b, CYL(0.12, 0.16, 0.08, 16), M.steel, x, 2.26, 2.0); }   // tea in big flasks
  } else if (food) {
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let j = 0; j < 2; j++) box(0.62, 0.34, 0.5, j ? 'ration' : 'card', s * 0.8, 1.88 + j * 0.35, -0.1 + i * 0.56, (i + j) % 3 * 0.05);
    for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(0.3, 0.17, 0.42); part(b, g, M.tarp, (i % 3 - 1) * 0.62, 1.86 + Math.floor(i / 3) * 0.24, 2.6 + (i % 2) * 0.35, 0, i * 0.4, 0); }   // flour and groats
    for (let i = 0; i < 3; i++) box(0.62, 0.16, 1.2, 'bread', 0, 1.8 + i * 0.18, 0.4);
    for (const x of [-0.25, 0.25]) { part(b, CYL(0.19, 0.2, 0.5, 18), M.silver, x, 1.96, 1.55); part(b, CYL(0.11, 0.19, 0.12, 18), M.silver, x, 2.27, 1.55); part(b, CYL(0.12, 0.12, 0.06, 18), M.steel, x, 2.35, 1.55); }   // milk cans
  } else {
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) box(0.98, 0.25, 0.42, j === 2 ? 'rpg' : 'ammo', s * 0.58 + (j % 2) * 0.03, 1.84 + j * 0.27, -0.12 + i * 0.52, (i * 3 + j) % 4 * 0.02);
    for (let i = 0; i < 3; i++) box(1.9, 0.27, 0.36, 'rpg', 0, 1.84 + i * 0.29, 2.25, i * 0.03);
    for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38; part(b, CYL(0.065, 0.065, 0.95, 14), M.greenD, x, 1.8, 3.05, Math.PI / 2); part(b, CYL(0.02, 0.065, 0.18, 14), M.brass, x, 1.8, 2.49, -Math.PI / 2); }   // shells on the floor
    for (let i = 0; i < 4; i++) part(b, BOX(0.36, 0.2, 0.16), M.steel, -0.75 + i * 0.5, 2.06, 3.2);
  }
  bake(b); return m;
}
VSPEC.zilf = { ...VSPEC.zil, build: () => supTruck(true), sup: 'food' };
VSPEC.zila = { ...VSPEC.zil, build: () => supTruck(false), sup: 'ammo', boom: 9 };
if (typeof ENG !== 'undefined' && ENG.zil) ENG.zilf = ENG.zila = ENG.zil;

// ---- the menu ----
const supBox = document.createElement('div');
supBox.style.cssText = strikeBox.style.cssText; $('hud').appendChild(supBox);
const supWait = k => Math.max(0, Math.ceil(SUP.cd[k] - (GAME.t || 0)));
const supKinds = () => ['zilf', 'zila', ...(coldAir() < COLD_ON ? ['zilw'] : []), ...SUP_LIFT[PL.side === 'muj' ? 'muj' : 'sov']];
const supCdOf = k => k === 'zilf' || k === 'zila' || k === 'zilw' ? k : 'lift';
function supShow(on) { SUP.open = on; SUP.t = 9; supBox.style.display = on ? 'block' : 'none'; if (on) { strikeShow(false); supDraw(); } }
function supDraw() {
  const heli = tr(PL.side === 'muj' ? 'supUh' : 'supMi');
  supBox.innerHTML = `<b style="color:#f2c94c">${tr('supTitle')}</b>` + supKinds().map((k, i) => { const w = supWait(supCdOf(k)); return `<br><b style="color:#f2c94c">${i + 1}</b> — ${supCdOf(k) !== 'lift' ? tr('sup_' + k) : heli + ': ' + tr('veh_' + k)}${w ? ` <span style="color:#e8836f">${w} ${tr('u_s')}</span>` : ''}`; }).join('') + `<br><small>${tr('supHint')}</small>`;
}
const _supKey = playerKey;
playerKey = function (code) {
  const foot = GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !PL.ride && !PL.armor;
  if (!foot && SUP.open) supShow(false);
  if (foot) {
    if (PL.evacMap === 'sup' && code === 'KeyY') { PL.evacMap = null; SND.click(); return; }
    if (!PL.evacMap) {
      if (SUP.open) {
        const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(code), k = supKinds()[i];
        if (k) {
          SND.click(); SUP.t = 9; const w = supWait(supCdOf(k)); if (w) { HUD.msg(tr('supCd').replace('%', w)); return; }
          supShow(false); SUP.pick = k; const s = 640 / (WORLD.play * 2.1);
          PL.evacMap = 'sup'; PL.mapCur = { x: clamp(320 + PL.body.pos.x * s, 0, 640), y: clamp(320 + PL.body.pos.z * s, 0, 640) }; PL.emapL = PL.emapR = true; return;
        }
        supShow(false); if (code === 'KeyY') { SND.click(); return; }
      } else if (code === 'KeyY' && MISSION) { if (typeof BN !== 'undefined' && BN.on) bnSet(false); supShow(true); SND.click(); return; }
      if (code === 'Digit9') { supEatStart(); return; }
      if (code === 'KeyF' && supTake()) return;
    }
  } else if (code === 'KeyF' && GAME.state === 'play' && PL.veh && PL.body && PL.body.alive && !isAir(PL.veh) && supRearm()) return;
  return _supKey(code);
};

// ---- calling ----
function supCall(pick) {
  const p = PL.body.pos, side = PL.side, k = SUP.pick, now = GAME.t || 0, c = pick || p, lift = supCdOf(k) === 'lift';
  if (!k || supWait(supCdOf(k))) return;
  if (pick && evacWet(c.x, c.z)) { HUD.msg(tr('evacWater')); return; }
  const b = (MAP && MAP.bases && MAP.bases[side]) || { x: c.x, z: c.z + 1500 };
  let dx = b.x - c.x, dz = b.z - c.z, L = Math.hypot(dx, dz); if (L < 1) { dx = 0; dz = 1; L = 1; }
  const ux = dx / L, uz = dz / L, yaw = Math.atan2(ux, uz);
  if (lift) {
    const d = Math.max(400, Math.min(L, 1400)), q = evacLZ(c.x + ux * (pick ? 0 : 24), c.z + uz * (pick ? 0 : 24), pick ? 22 : 12);
    const u = addVeh(side === 'muj' ? 'uh1' : 'mi8', side, c.x + ux * d, c.z + uz * d, yaw, { alt: 90 }), A = u.ai; u.speed = 30; u.evac = true; u.crew = true; u.cargo = 0;
    A.lz = V3(q.x, 0, q.z); A.phase = 'go'; A.home = V3(b.x + ux * 200, 0, b.z + uz * 200); A.bt = 999;
    const v = addVeh(k, side, u.pos.x, u.pos.z, yaw); v.crew = false; v.evac = true; if (MP.client) u.own = v.own = true;
    v.root.updateMatrixWorld(true); const top = Math.min(2.2, new THREE.Box3().setFromObject(v.root).max.y - v.root.position.y);
    const S = { u, v, top, p: V3(u.pos.x, u.pos.y - SUP_ROPE, u.pos.z), vel: V3(-Math.sin(yaw) * 30, 0, -Math.cos(yaw) * 30), t: 0, off: false, near: !pick }; u.sling = S; SUP.slings.push(S); supHang(S, 0);
    PL.smoke = { p: V3(q.x, q.y, q.z), t: 60 }; HUD.radio(tr('supLift').replace('%', tr('veh_' + k)));
  } else {
    let s = null; for (const q0 of [420, 320, 520, 240, 180]) { const q = freeSpot(c.x + ux * Math.min(q0, Math.max(120, L * 0.9)), c.z + uz * Math.min(q0, Math.max(120, L * 0.9)), 25); if (!evacWet(q.x, q.z)) { s = q; break; } }
    if (!s) s = freeSpot(c.x + ux * 200, c.z + uz * 200, 40);
    const u = addVeh(k, side, s.x, s.z, yaw), A = u.ai; u.evac = true; u.crew = true; if (MP.client) u.own = true;
    A.path = [V3(c.x, 0, c.z)]; A.pi = 0; A.go = true; A.spd = 0.95; A.bt = 999;
    SUP.list.push({ u, c: pick ? V3(pick.x, 0, pick.z) : null, home: V3(b.x, 0, b.z), stage: 'come', t: 0, re: 0, best: 1e9, bestT: 0 });
    HUD.radio(tr('supGo_' + k));
  }
  SUP.cd[supCdOf(k)] = now + SUP_CD[supCdOf(k)]; SND.click();
}

// ---- the trucks ----
function supLeave(R) { const u = R.u, A = u.ai; R.stage = 'home'; R.t = 0; A.halt = false; A.go = true; A.path = [R.home.clone()]; A.pi = 0; A.stuckT = 0; }
function supTrucks(dt) {
  for (let i = SUP.list.length - 1; i >= 0; i--) {
    const R = SUP.list[i], u = R.u, A = u.ai, B = PL.body; R.t += dt;
    if (!u.alive || !UNITS.includes(u)) { if (R.stage !== 'home') HUD.radio(tr('supLost')); SUP.list.splice(i, 1); continue; }
    if (u.player) { u.evac = false; SUP.list.splice(i, 1); continue; }   // you took the wheel: it is yours now
    if (R.stage === 'come') {
      const c0 = R.c || (B && B.alive ? B.pos : R.last || u.pos), c = V3(c0.x + (u.type === 'zila' ? 5 : -5), 0, c0.z), d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z); R.last = V3(c0.x, 0, c0.z);
      if ((R.re -= dt) <= 0) { R.re = 1.5; A.path = [V3(c.x, 0, c.z)]; A.pi = 0; A.go = true; }
      if (d < R.best - 5) { R.best = d; R.bestT = R.t; }
      else if (R.t - R.bestT > 20 && d > 45) {   // stuck in the hills: it finds another way round
        const q = freeSpot(c.x + (u.pos.x - c.x) * 40 / d, c.z + (u.pos.z - c.z) * 40 / d, 15); R.bestT = R.t;
        if (!evacWet(q.x, q.z)) { u.pos.set(q.x, q.y, q.z); u.speed = 0; A.stuckT = 0; A.revT = 0; R.best = 40; R.re = 0; }
      }
      if (d < (R.c ? 10 : 13) || d < 32 && R.t - R.bestT > 10) {   // there, or close by with something in the way
        A.halt = true; R.stage = 'wait'; R.t = 0; HUD.radio(tr('supHere_' + u.type)); }
      else if (R.t > 240) { HUD.radio(tr('evacLeft')); supLeave(R); }
    } else if (R.stage === 'wait') { if (R.t > SUP_WAIT || (u.stock ?? SUP_STOCK) <= 0) { HUD.radio(tr('supBye')); supLeave(R); } }
    else { const d = B ? Math.hypot(B.pos.x - u.pos.x, B.pos.z - u.pos.z) : 1e9; if (d > 350 || R.t > 60 && d > 120 || R.t > 180) { u.gone = true; SUP.list.splice(i, 1); } }
  }
  // the men round a supply truck: they eat, and the grenades come back
  if ((SUP.healT -= dt) > 0) return; SUP.healT = 1;
  for (const v of UNITS) if (v.S && v.S.sup && v.alive && Math.abs(v.speed) < 1.5) for (const m of UNITS) {
    if (m.kind !== 'man' || !m.alive || m.isPlayer || m.mirror || m.remote || m.inVeh || m.side !== v.side || m.pos.distanceToSquared(v.pos) > 625) continue;
    if (v.S.sup === 'food') m.hp = Math.min(m.maxHp || 100, m.hp + 5); else if (v.S.sup === 'ammo' && m.role === 'storm' && m.ai) m.ai.nade = Math.max(m.ai.nade || 0, 2);
  }
}
function supNear(moving = false) {
  if (!PL.body) return null; const p = PL.body.pos; let best = null, bd = PL.veh ? 12 : 3.2;
  for (const u of UNITS) if (u.S && u.S.sup && u !== PL.veh && u.alive && u.side === PL.side && (moving || Math.abs(u.speed) < 2)) { const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) - (PL.veh ? 0 : 1.3); if (d < bd) { bd = d; best = u; } }
  return best;
}
const supUse = u => { u.stock = (u.stock ?? SUP_STOCK) - 1; SND.clank(u.pos); };
function supFill() {   // everything you carry, back to a full load; false if there was nothing to fill
  const W = PL.weapons, C = PL.char || {}; let n = 0; const up = (o, k, v) => { if (o && (o[k] || 0) < v) { o[k] = v; n++; } };
  if (W.pri) { const S = priSpec(); up(W.pri, 'mag', S.mag); up(W.pri, 'res', S.res); }
  const at = C.id === 'at' ? 5 : 3; for (const [k, r] of [['rpg', at], ['atgm', at], ['stinger', 2]]) if (W[k]) { up(W[k], 'mag', 1); up(W[k], 'res', r); }
  for (const k of ['tm62', 'wire']) up(W[k], 'mag', 3); up(PL, 'grenades', C.gren ?? 4); for (const [k, v] of Object.entries(PL.kit0 || WD_KIT)) up(PL, k, v); return n > 0;
}
function supTake() {
  const u = supNear(); if (!u) { if (!supNear(true)) return false; HUD.msg(tr('supRoll')); return true; }
  if ((u.stock ?? SUP_STOCK) <= 0) { HUD.msg(tr('supEmpty')); return true; }
  if (u.S.sup === 'warm') { coldTake(u); return true; }
  if (u.S.sup === 'food') { if (PL.food >= RATION_MAX) { HUD.msg(tr('foodFull')); return true; } PL.food++; supUse(u); HUD.msg(tr('foodGot').replace('%', PL.food)); }
  else if (PL.reloadT > 0) return true;
  else if (supFill()) { supUse(u); HUD.msg(tr('ammoGot')); } else HUD.msg(tr('ammoFull'));
  return true;
}
function supRearm() {
  const v = PL.veh, u = supNear(); if (!u || u.S.sup !== 'ammo') return false;
  if (Math.abs(v.speed) > 1.5) { HUD.msg(tr('supStop')); return true; }
  if ((u.stock ?? SUP_STOCK) <= 0) { HUD.msg(tr('supEmpty')); return true; }
  let n = 0; if (v.S.fiber && v.ammoF < v.S.fiber) { v.ammoF = v.S.fiber; n++; } if (v.S.sam && v.ammoS < v.S.sam.n) { samLoad(v); n++; }
  if (n) { supUse(u); HUD.msg(tr('ammoGotV')); } else HUD.msg(tr('ammoFull')); return true;
}
function supPrompt(p) {   // the line at the bottom of the screen
  if (PL.ride || PL.armor || !PL.body || !PL.body.alive) return p; if (!PL.veh && PL.w === 'shovel' && PIT.list.length && digRoomOf(PL.body.pos)) return tr('digRoomHint'); const u = supNear(); if (!u) return p;
  if (PL.veh) return u.S.sup === 'ammo' && (PL.veh.S.fiber || PL.veh.S.sam) ? 'F — ' + tr('supVeh') + ' · ' + p : p;
  const n = Math.ceil(u.stock ?? SUP_STOCK); return tr('veh_' + u.type) + ': F — ' + tr(u.S.sup === 'food' ? 'supFood' : u.S.sup === 'warm' ? 'supWarm' : 'supAmmo') + ' (' + n + ') · E — ' + tr('drive');
}

// ---- the ration ----
function rationModel() {
  const g = new THREE.Group(), tin = new THREE.Group(); part(g, BOX(0.15, 0.05, 0.1), supMat('ration'), -0.05, 0, 0, 0.5, 0.25, 0); g.add(tin); tin.position.set(0.09, 0.02, -0.01); tin.rotation.x = 0.45;
  part(tin, CYL(0.038, 0.038, 0.045, 24), M.silver, 0, 0, 0); for (const y of [-0.021, 0.021]) { const t = new THREE.TorusGeometry(0.038, 0.002, 6, 24); t.rotateX(Math.PI / 2); part(tin, t, M.steel, 0, y, 0); }
  part(tin, CYL(0.035, 0.035, 0.004, 20), M.wood, 0, 0.018, 0); part(tin, CYL(0.036, 0.036, 0.0015, 20), M.silver, 0, 0.05, -0.045, 1.15);
  const sp = g.userData.spoon = new THREE.Group(); g.add(sp); const e = new THREE.SphereGeometry(1, 12, 8); e.scale(0.012, 0.004, 0.017); part(sp, e, M.silver, 0, 0, 0); part(sp, BOX(0.006, 0.002, 0.1), M.silver, 0, 0.004, 0.06);
  const sl = gnSleeve(PL.side, PL.camo ? camoMat(PL.camo) : null), sk = gnSkin(PL.side), l = grp(g), r = grp(sp); gnArms(l, null, [-0.05, -0.035, 0.015, 0.075], sl, sk); r.scale.setScalar(0.82); r.rotation.set(0.45, 0.25, 0); r.position.y = 0.03; gnArms(r, [-0.004, 0.03, 0.085], null, sl, sk); bake(l); bake(r);
  g.traverse(o => { if (o.isMesh) o.renderOrder = 10; }); return g;
}
function supEatStart() {
  if (PL.eatT > 0 || PL.swim || PL.bandT > 0 || PL.reloadT > 0 || PL.useT > 0) return;
  if (!(PL.food > 0)) { HUD.msg(tr('foodNone')); return; }
  if (typeof BN !== 'undefined' && BN.on) bnSet(false); PL.eatT = 4; HUD.msg(tr('foodEat')); SND.click();
}
// ---- hunger: full to empty in about twelve minutes, sooner if you run. Under 25 you run slower, at zero health drains to 40 ----
const HUN_T = 720, HUN_LOW = 25;
function supHunger(dt, B) {
  if (!B.alive || GAME.state !== 'play' && !(MP.on && GAME.state === 'pause')) return;
  const run = !PL.veh && (KEY.ShiftLeft || KEY.ShiftRight) && Math.hypot(B.vel.x, B.vel.z) > 3; PL.hunger = Math.max(0, PL.hunger - dt * 100 / HUN_T * (PL.veh || PL.ride ? 0.6 : run ? 1.7 : 1));
  const h = PL.hunger, st = h <= 0 ? 2 : h < HUN_LOW ? 1 : 0; if (st > PL.hunS) HUD.msg(tr(st === 2 ? 'hunZero' : 'hunLow')); PL.hunS = st;
  if (st === 2 && !PL.veh && B.hp > 40) B.hp = Math.max(40, B.hp - 0.8 * dt);
  const f = (PL.fedOn ? 1.12 : 1) * (st === 2 ? 0.8 : st ? 0.9 : 1); if (f !== PL.hunK) { PL.spdK = (PL.spdK || 1) * f / PL.hunK; PL.hunK = f; }
  const v = Math.ceil(h); if (v !== SUP.hv) { SUP.hv = v; $('hunBar').style.width = v + '%'; $('hunBar').style.background = v > 50 ? '#b98a4a' : v > HUN_LOW ? '#d9a441' : '#c3402f'; $('hunV').textContent = v + '%'; }
}
function supEat(dt) {
  const B = PL.body; if (!B) return; let g = VIEW.ration;
  if (PL.eatT > 0) {
    if (!B.alive || PL.swim || PL.veh) PL.eatT = 0;
    else {
      const b0 = Math.floor(PL.eatT); PL.eatT -= dt; PL.switchT = Math.max(PL.switchT || 0, 0.2);
      if (Math.floor(PL.eatT) !== b0 && AU.ctx) burst(AU.master, anow(), 'bandpass', 900, 1.5, 0.06, 0.14);
      if (PL.eatT <= 0) { PL.food--; PL.healQ = 60; PL.fedT = 120; PL.fedOn = true; PL.hunger = Math.min(100, PL.hunger + 60); HUD.msg(tr('foodDone')); }
    }
    if (!g || g.parent !== VIEW.root) { g = VIEW.ration = rationModel(); VIEW.root.add(g); }
    const k = 4 - PL.eatT, up = Math.min(1, k * 3, Math.max(0, PL.eatT) * 3), bite = Math.max(0, Math.sin(k * 5)); g.position.set(0, -0.36 + 0.21 * up, -0.42); g.userData.spoon.position.set(0.09 - bite * 0.05, 0.03 + bite * 0.12, 0.02 + bite * 0.12); g.userData.spoon.rotation.x = -0.5 + bite * 0.4;
  }
  if (g) g.visible = PL.eatT > 0;
  if (PL.healQ > 0 && B.alive) { const q = Math.min(PL.healQ, 6 * dt), M_ = B.maxHp || 100; PL.healQ -= q; B.hp = Math.min(M_, B.hp + q); }
  if (PL.fedOn && (PL.fedT -= dt) <= 0) PL.fedOn = false;
  supHunger(dt, B);
}
const _supSpawn = spawnPlayer;
spawnPlayer = function (...a) { const r = _supSpawn(...a); PL.food = 2; PL.eatT = PL.healQ = PL.fedT = 0; PL.fedOn = false; PL.hunger = 100; PL.hunK = 1; PL.hunS = 0; return r; };
const _supPlayer = updatePlayer;
updatePlayer = function (dt) { _supPlayer(dt); supEat(dt); };

// ---- the load on its sling ----
const _spH = V3(), _spD = V3();
function supHang(S, dt) {   // a weight on a rope of a fixed length under the helicopter
  const u = S.u, v = S.v; _spH.set(u.pos.x, u.pos.y + 0.1, u.pos.z);
  for (let i = 0; i < 3 && dt; i++) {
    const h = Math.min(dt, 0.1) / 3; S.vel.y -= 9.8 * h; { const q = 1 - Math.exp(-1.6 * h); S.vel.x += (u.vel.x * 0.93 - S.vel.x) * q; S.vel.y += (u.vel.y - S.vel.y) * q * 0.4; S.vel.z += (u.vel.z * 0.93 - S.vel.z) * q; } S.p.addScaledVector(S.vel, h);
    _spD.copy(S.p).sub(_spH); const L = _spD.length() || 1, R = S.len || SUP_ROPE; if (L > R) { _spD.multiplyScalar(1 / L); S.p.copy(_spH).addScaledVector(_spD, R); const w = (S.vel.x - u.vel.x) * _spD.x + (S.vel.y - u.vel.y) * _spD.y + (S.vel.z - u.vel.z) * _spD.z; if (w > 0) S.vel.addScaledVector(_spD, -w); }
  }
  if (S.p.distanceTo(_spH) > (S.len || SUP_ROPE) * 1.6) { S.p.copy(_spH).y -= SUP_ROPE; S.vel.copy(u.vel); }
  v.yaw = angLerp(v.yaw, u.yaw, Math.min(1, dt * 1.5)); const c = Math.cos(v.yaw), s = Math.sin(v.yaw), ox = clamp((S.p.x - _spH.x) / SUP_ROPE, -0.6, 0.6), oz = clamp((S.p.z - _spH.z) / SUP_ROPE, -0.6, 0.6);
  v.pitch = -(ox * s + oz * c) * 0.8; v.roll = (ox * c - oz * s) * 0.8; v.pos.set(S.p.x, S.p.y - S.top - 0.9, S.p.z); v.speed = 0; supPut(v);
}
const supPut = v => { v.root.position.copy(v.pos); v.root.rotation.set(v.pitch, v.yaw, v.roll, 'YXZ'); };
function supDown(S, say) {
  S.off = true; const v = S.v; S.u.sling = null; v.evac = false; v.crew = !!v.player; v.pitch = v.roll = 0; v.speed = 0; v.pos.y = heightAt(v.pos.x, v.pos.z); placeVeh(v, 0); SND.clank(v.pos);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; SMOKE.add(v.pos.x + Math.cos(a) * 2, v.pos.y + 0.3, v.pos.z + Math.sin(a) * 2, Math.cos(a) * 3, 0.6, Math.sin(a) * 3, ...SUP_DUST); }
  if (say) HUD.radio(tr('supDown').replace('%', tr('veh_' + v.type)));
}
const _supHeli = transportHeli;
transportHeli = function (u, dt, ground) {
  const S = u.sling, A = u.ai; if (u.lift && !S) { liftHeli(u, dt, ground); return; }
  if (!S && A.up > 0) { A.up -= dt; A.phase = 'back'; supHover(u, V3(u.pos.x, u.pos.y + 12, u.pos.z), dt); return; }
  if (!S) return _supHeli(u, dt, ground);
  const lz = A.lz, dh = Math.hypot(lz.x - u.pos.x, lz.z - u.pos.z), g = heightAt(lz.x, lz.z);
  if (dh < 500 && (A.fl = (A.fl || 0) - dt) <= 0) { A.fl = 5; u.flareT = 3; }   // flares on the way in: it hangs there an easy target
  if (S.up) { supHover(u, V3(S.up.x, S.up.y + SUP_ROPE + S.top + 24, S.up.z), dt); if (S.v.pos.y - S.up.y > 17) S.up = null; return; }   // straight up with it first, over the trees and roofs
  if (A.phase === 'go') { airMove(u, dt, V3(lz.x, Math.max(ground + 55, g + 50), lz.z), dh > 420 ? u.S.maxV * 0.8 : Math.max(10, dh * 0.12), 1.2); if (dh < 60) A.phase = 'land'; return; }
  A.phase = 'land'; const low = dh < 3 ? g + SUP_ROPE + S.top - 0.6 : dh < 12 ? g + 26 : Math.max(g + 34, heightAt(u.pos.x, u.pos.z) + 30); supHover(u, V3(lz.x, low, lz.z), dt);
};
function supHover(u, w, dt) {   // hold over a point and come down on it, the nose where it was
  const k = Math.min(1, dt * 1.1), dx = w.x - u.pos.x, dz = w.z - u.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.min(10, d * 0.4), ax = u.vel.x, az = u.vel.z;
  u.vel.x = lerp(ax, dx / d * s, k); u.vel.z = lerp(az, dz / d * s, k); u.vel.y = lerp(u.vel.y, clamp((w.y - u.pos.y) * 0.6, -4, 5), k); u.pos.addScaledVector(u.vel, dt); u.speed = Math.hypot(u.vel.x, u.vel.z);
  const c = Math.cos(u.yaw), q = Math.sin(u.yaw), f = Math.min(1, dt * 1.5); u.pitch = lerp(u.pitch, clamp((u.vel.x * q + u.vel.z * c) * 0.02, -0.2, 0.2), f); u.roll = lerp(u.roll, clamp(-(u.vel.x * c - u.vel.z * q) * 0.02, -0.2, 0.2), f);
}
const SUP_DUST = [1.8, 0.8, 3.5, 0xb8a27c, 0xcabb98, 0.45, 0, 1, -0.02];
function supSlings(dt) {
  for (let i = SUP.slings.length - 1; i >= 0; i--) {
    const S = SUP.slings[i], u = S.u, v = S.v; S.t += dt;
    if (S.off || !UNITS.includes(v) || !v.alive) { u.sling = null; if (u.ai) u.ai.up = 2.5; if (!S.off) HUD.radio(tr('supLostL')); SUP.slings.splice(i, 1); continue; }
    if (S.fall || !u.alive || u.falling || !UNITS.includes(u)) {   // the helicopter is hit: the load falls on its own
      if (!S.fall) { S.fall = true; u.sling = null; HUD.radio(tr('supLostL')); }
      S.vel.y -= 9.8 * dt; S.p.addScaledVector(S.vel, dt); v.pos.set(S.p.x, S.p.y - S.top - 0.9, S.p.z); v.roll += dt * 0.7; const g = heightAt(v.pos.x, v.pos.z);
      if (v.pos.y <= g) { const hard = -S.vel.y; supDown(S, false); SUP.slings.splice(i, 1); if (hard > 7) damage(v, 1e5, 'blast', S.foe && S.me && PL.body || null, 'body'); } else supPut(v); continue;
    }
    _spO.copy(v.pos); supHang(S, dt); const g = heightAt(v.pos.x, v.pos.z);
    if (S.carry && PL.veh === v) { v.vel.copy(S.vel); camera.position.add(_spO.subVectors(v.pos, _spO)); }   // you are inside: the view goes with the machine, not a frame behind
    if (v.player && !S.carry || v.pos.y <= g + 0.15 && u.ai.phase === 'land') { supDown(S, !S.carry); u.ai.up = 2.5; }
    else if (v.pos.y < g) { v.pos.y = g; supPut(v); }
  }
  supRopes();
}
// the four cables from the hook to the corners. On the other players' screens: any car or gun that hangs under a helicopter
function supRopes() {
  const L = SUP.slings.filter(S => !S.off && !S.fall && S.u.alive).map(S => [S.u, S.v, S.top]);
  if (MP.on) for (const u of UNITS) if ((u.mirror || u.remote) && (u.type === 'mi8' || u.type === 'uh1') && u.alive && !u.falling) for (const v of UNITS) if ((v.mirror || v.remote) && v.kind === 'veh' && !isAir(v) && v.alive && u.pos.y - v.pos.y > 7 && u.pos.y - v.pos.y < 15 && Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z) < 8 && v.pos.y - heightAt(v.pos.x, v.pos.z) > 0.8) { L.push([u, v, 1.4]); break; }
  while (SUP.ropes.length < L.length) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const c = CYL(i ? 0.022 : 0.03, i ? 0.022 : 0.03, 1, 6); g.add(new THREE.Mesh(c, M.black)); } scene.add(g); SUP.ropes.push(g); }
  SUP.ropes.forEach((g, i) => {
    g.visible = i < L.length; if (!g.visible) return; if (g.parent !== scene) scene.add(g); const [u, v, top] = L[i], h = v.m.half; v.root.updateMatrixWorld(true);
    const a = V3(u.pos.x, u.pos.y + 0.2, u.pos.z), t = v.root.localToWorld(V3(0, top + 0.9, 0)), k = a.clone().lerp(t, 0.55);
    g.children.forEach((c, j) => { const p = j ? k : a, q = j ? v.root.localToWorld(V3((j & 1 ? 1 : -1) * h.x * 0.75, Math.min(top, h.y * 1.4), (j > 2 ? 1 : -1) * h.z * 0.65)) : k; c.position.copy(p).add(q).multiplyScalar(0.5); c.scale.y = p.distanceTo(q); c.quaternion.setFromUnitVectors(_spD.set(0, 1, 0), q.clone().sub(p).normalize()); });
  });
}
// ---- the player's own vehicle on the sling, with him inside (evac.js: I in a ground vehicle) ----
const _spO = V3();
const liftOn = v => !!v && SUP.slings.some(S => S.v === v && !S.off);
function liftHeli(u, dt, ground) {   // to the vehicle, over it, down until the cables reach it
  const v = u.lift, A = u.ai, P = v.pos, dh = Math.hypot(P.x - u.pos.x, P.z - u.pos.z); A.lz.set(P.x, 0, P.z);
  if (dh < 500 && (A.fl = (A.fl || 0) - dt) <= 0) { A.fl = 5; u.flareT = 3; }
  if (A.phase === 'go' || dh > 120) { A.phase = 'go'; airMove(u, dt, V3(P.x, Math.max(ground + 45, P.y + 45), P.z), dh > 420 ? u.S.maxV * 0.8 : Math.max(10, dh * 0.12), 1.2); if (dh < 60) A.phase = 'hook'; return; }
  if (u.liftTop == null) { v.root.updateMatrixWorld(true); u.liftTop = clamp(new THREE.Box3().setFromObject(v.root).max.y - v.root.position.y, 0.8, 2.2); }
  const y = P.y + u.liftTop + 0.8 + SUP_ROPE, still = Math.abs(v.speed) < 1;
  supHover(u, V3(P.x, dh < 3 && still ? y : dh < 12 ? P.y + 24 : Math.max(P.y + 32, heightAt(u.pos.x, u.pos.z) + 28), P.z), dt);
  if (still && dh < 1.5 && Math.abs(u.pos.y - y) < 0.6) liftHook(u, v);
}
function liftHook(u, v) {
  for (const t of TOW.slice()) if (t.v === v || t.g === v) unhitch(t);   // a gun on the hook stays here
  const top = u.liftTop, S = { u, v, top, p: V3(v.pos.x, v.pos.y + top + 0.9, v.pos.z), vel: V3(), t: 0, off: false, near: true, carry: true, up: v.pos.clone() };
  u.lift = null; u.sling = S; SUP.slings.push(S); v.speed = 0; SND.clank(v.pos);
  const D = EVAC.dest, dx = u.pos.x - D.x, dz = u.pos.z - D.z, L = Math.hypot(dx, dz) || 1, k = D.pick ? 0 : (D.r || 30) + 40, q = evacLZ(D.x + dx / L * k, D.z + dz / L * k, 20);
  u.ai.lz.set(q.x, 0, q.z); u.ai.phase = 'go';
}
function liftUpdate() {
  const u = EVAC.u, v = EVAC.v, B = PL.body, A = u.ai;
  if (EVAC.stage === 'come') {
    if (!u.alive || !UNITS.includes(u)) { HUD.radio(tr('evacLost')); evacRelease(); return; }
    if (u.sling) { EVAC.stage = 'go'; EVAC.sl = u.sling; HUD.radio(tr('liftGo').replace('%', EVAC.dest.name || '')); return; }
    if (!B || !B.alive || EVAC.t > EVAC_COME) { u.lift = null; if (B && B.alive) HUD.radio(tr('evacLeft')); evacRelease(); return; }
    if (PL.veh !== v || !v.alive) {   // you got out (or it was knocked out): it lands beside you and takes you alone
      const q = evacLZ(B.pos.x + (u.pos.x > B.pos.x ? 25 : -25), B.pos.z, 14); u.lift = null; A.lz.set(q.x, 0, q.z); A.phase = 'go'; EVAC.kind = 'air'; EVAC.reT = 3; PL.smoke = { p: V3(q.x, q.y, q.z), t: 45 };
    }
    return;
  }
  const S = EVAC.sl; if (!S.off && SUP.slings.includes(S)) return;
  if (S.off && !S.fall && v.alive) HUD.radio(tr('liftThere'));
  EVAC.u = EVAC.v = EVAC.sl = null; EVAC.stage = '';   // (it flies home by itself)
}
const _liftDrive = driveVeh, _liftExit = exitVeh;
driveVeh = function (u, thr, steer, dt) { if (u.player && liftOn(u)) { u.speed = 0; return; } return _liftDrive(u, thr, steer, dt); };   // the wheels are off the ground
exitVeh = function () { const v = PL.veh; if (v && v.alive && liftOn(v)) { HUD.msg(tr('liftNoExit')); return; } return _liftExit(); };
function supUpdate(dt) {
  if (GAME.state !== 'play' && !(MP.on && GAME.state === 'pause')) return;
  if (SUP.open) { const w = Math.floor(GAME.t || 0); if ((SUP.t -= dt) <= 0 || PL.veh || PL.ride || !PL.body || !PL.body.alive) supShow(false); else if (w !== SUP.w) { SUP.w = w; supDraw(); } }
}
// the loads hang where they should before anything is drawn or sent to the other players, and while you wait for a new life too
const _supUnits = updateUnits;
updateUnits = function (dt) { _supUnits(dt); if (SUP.list.length || SUP.slings.length || SUP.ropes.length || MP.on) supSlings(dt); if (GAME.state !== 'menu') supTrucks(dt); };
function supClear() { supShow(false); SUP.list.length = SUP.slings.length = 0; for (const k in SUP.cd) SUP.cd[k] = 0; for (const g of SUP.ropes) g.visible = false; }

Object.assign(NUKE_STR.ru, { digRoomHint: 'Смотри на стену и держи ЛКМ — прокопать ещё одну комнату', digRoom: 'Копаешь комнату…', digRoomOk: 'Комната готова — блиндаж стал больше', digMany: 'Больше комнат здесь не выкопать', digMeets: 'Не хватает места: рядом другой ход. Выбери другую стену или прокопай сначала коридор', hunger: 'Сытость', hunLow: 'Ты голоден: бегаешь медленнее. Съешь сухпай — 9', hunZero: 'Ты совсем без сил от голода: здоровье уходит. Сухпай — 9, провизия — Y', supTitle: 'СНАБЖЕНИЕ', sup_zilf: 'грузовик с провизией', sup_zila: 'грузовик с патронами', supMi: 'Ми-8 привезёт', supUh: 'UH-1 привезёт', supHint: 'Цифра — вызвать, место на карте · Y — закрыть', supCd: 'Будет готово через % с',
  emap_sup: 'СНАБЖЕНИЕ: мышь — куда · ЛКМ — туда · ПКМ — ко мне · Y — отмена', veh_zilf: 'ЗИЛ-131 с провизией', veh_zila: 'ЗИЛ-131 с патронами', supGo_zilf: 'Грузовик с провизией выехал', supGo_zila: 'Грузовик с патронами выехал — береги его от огня', supHere_zilf: 'Провизия на месте. Подойди и жми F — сухпай', supHere_zila: 'Патроны на месте. Подойди и жми F',
  supBye: 'Грузовик уезжает', supLost: 'Грузовик снабжения уничтожен', supLostL: 'Груз на подвеске потерян', supLift: 'Вертолёт взял груз на подвеску: %. Садит у дыма', supDown: 'Груз на земле: %. Подойди и жми E', supEmpty: 'Кузов пуст', supFood: 'взять сухпай', supAmmo: 'пополнить боезапас', supVeh: 'загрузить ракеты', drive: 'за руль', supRoll: 'Грузовик ещё едет — дождись остановки', supStop: 'Остановись у грузовика',
  foodFull: 'Больше трёх сухпайков не унести', foodGot: 'Взял сухпай: % из 3. Съесть — 9', foodNone: 'Сухпайков нет — вызови грузовик с провизией (Y)', foodEat: 'Ешь сухпай…', foodDone: 'Подкрепился: здоровье растёт, две минуты бегаешь быстрее', ammoGot: 'Боезапас полон: патроны, гранаты, бинты', ammoGotV: 'Ракеты загружены', ammoFull: 'Всё и так полное', ration: 'сухпай', supKey: 'снабжение' });
Object.assign(NUKE_STR.uk, { digRoomHint: 'Дивись на стіну й тримай ЛКМ — прокопати ще одну кімнату', digRoom: 'Копаєш кімнату…', digRoomOk: 'Кімната готова — бліндаж став більшим', digMany: 'Більше кімнат тут не викопати', digMeets: 'Бракує місця: поруч інший хід. Обери іншу стіну або прокопай спершу коридор', hunger: 'Ситість', hunLow: 'Ти голодний: бігаєш повільніше. З’їж сухпай — 9', hunZero: 'Ти зовсім без сил від голоду: здоров’я тане. Сухпай — 9, провізія — Y', supTitle: 'ПОСТАЧАННЯ', sup_zilf: 'вантажівка з провізією', sup_zila: 'вантажівка з набоями', supMi: 'Мі-8 привезе', supUh: 'UH-1 привезе', supHint: 'Цифра — викликати, місце на мапі · Y — закрити', supCd: 'Буде готово через % с',
  emap_sup: 'ПОСТАЧАННЯ: миша — куди · ЛКМ — туди · ПКМ — до мене · Y — скасувати', veh_zilf: 'ЗІЛ-131 з провізією', veh_zila: 'ЗІЛ-131 з набоями', supGo_zilf: 'Вантажівка з провізією виїхала', supGo_zila: 'Вантажівка з набоями виїхала — бережи її від вогню', supHere_zilf: 'Провізія на місці. Підійди й тисни F — сухпай', supHere_zila: 'Набої на місці. Підійди й тисни F',
  supBye: 'Вантажівка їде', supLost: 'Вантажівку постачання знищено', supLostL: 'Вантаж на підвісі втрачено', supLift: 'Вертоліт узяв вантаж на підвіс: %. Ставить біля диму', supDown: 'Вантаж на землі: %. Підійди й тисни E', supEmpty: 'Кузов порожній', supFood: 'взяти сухпай', supAmmo: 'поповнити боєзапас', supVeh: 'завантажити ракети', drive: 'за кермо', supRoll: 'Вантажівка ще їде — дочекайся зупинки', supStop: 'Зупинись біля вантажівки',
  foodFull: 'Більше трьох сухпайків не понести', foodGot: 'Взяв сухпай: % із 3. З’їсти — 9', foodNone: 'Сухпайків немає — виклич вантажівку з провізією (Y)', foodEat: 'Їси сухпай…', foodDone: 'Підкріпився: здоров’я зростає, дві хвилини бігаєш швидше', ammoGot: 'Боєзапас повний: набої, гранати, бинти', ammoGotV: 'Ракети завантажено', ammoFull: 'Усе й так повне', ration: 'сухпай', supKey: 'постачання' });
Object.assign(NUKE_STR.en, { digRoomHint: 'Face a wall and hold LMB — dig one more room', digRoom: 'Digging a room…', digRoomOk: 'The room is ready — the dugout is bigger', digMany: 'No more rooms can be dug here', digMeets: 'No room: another passage is close. Choose another wall or dig a corridor first', hunger: 'Food', hunLow: 'You are hungry: you run slower. Eat a ration — 9', hunZero: 'You are starving: health is draining. Ration — 9, provisions — Y', supTitle: 'SUPPLIES', sup_zilf: 'truck with provisions', sup_zila: 'truck with ammunition', supMi: 'Mi-8 brings', supUh: 'UH-1 brings', supHint: 'Number — call, then the place on the map · Y — close', supCd: 'Ready in % s',
  emap_sup: 'SUPPLIES: mouse — where to · LMB — there · RMB — to me · Y — cancel', veh_zilf: 'ZIL-131 with provisions', veh_zila: 'ZIL-131 with ammunition', supGo_zilf: 'The provisions truck is on its way', supGo_zila: 'The ammunition truck is on its way — keep it out of the fire', supHere_zilf: 'Provisions are here. Walk up and press F for a ration', supHere_zila: 'Ammunition is here. Walk up and press F',
  supBye: 'The truck is leaving', supLost: 'The supply truck is destroyed', supLostL: 'The slung load is lost', supLift: 'The helicopter has the load on its sling: %. It sets it down by the smoke', supDown: 'The load is down: %. Walk up and press E', supEmpty: 'The truck is empty', supFood: 'take a ration', supAmmo: 'refill ammunition', supVeh: 'load missiles', drive: 'drive', supRoll: 'The truck is still moving — wait for it to stop', supStop: 'Stop by the truck',
  foodFull: 'You cannot carry more than three rations', foodGot: 'Ration taken: % of 3. Eat with 9', foodNone: 'No rations left — call the provisions truck (Y)', foodEat: 'Eating a ration…', foodDone: 'Fed: health is coming back, you run faster for two minutes', ammoGot: 'Fully loaded: ammunition, grenades, bandages', ammoGotV: 'Missiles loaded', ammoFull: 'Everything is full already', ration: 'ration', supKey: 'supplies' });

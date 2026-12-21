'use strict';
// ======================= THE SHOVEL AND THE LAMPS =======================
// Every soldier carries an entrenching shovel (slot 6) and a few lights (slot 7).
// Shovel: hold the left button to throw up a parapet in front of you (crouch behind it and it covers you), hold the
// right button longer to dig a dugout: earth walls, a log roof under a heap of earth, a doorway facing you.
// Lights: the left button sets down a kerosene lantern, the right a candle, on the ground or on a parapet; at night
// they light up a dugout. A few real lights follow the lamps nearest the camera, the rest only glow.
// Everything dug or set down goes to the other players over the network.
const DIG = { list: [], lamps: [], pool: [], kind: null, t: 0, lock: false, msgT: 0, sndT: 0, poolT: 0, max: 400, maxLamps: 80 };
const DIG_NEED = { para: 2.5, dug: 9 };   // seconds of digging
const DIG_MAT = {
  glass: new THREE.MeshBasicMaterial({ color: 0xffd08a }),
  flame: new THREE.MeshBasicMaterial({ color: 0xffb347 }),
  wax: new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.6 }),
  tin: new THREE.MeshStandardMaterial({ color: 0x3c4436, roughness: 0.55, metalness: 0.6 }),
};
DIG_MAT.wax.color.convertSRGBToLinear(); DIG_MAT.tin.color.convertSRGBToLinear();
// the real lights, made once so the shaders never recompile
for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa850, 0, 12, 2); scene.add(l); DIG.pool.push(l); }

// ---- the shovel and the lamp in your hands ----
function digViewModels(side) {
  VIEW.shovel = new THREE.Group();
  { const wood = smat(0x7a5a3a), steel = smat(0x4a4f45, 0.5);
    part(VIEW.shovel, CYL(0.016, 0.018, 0.5, 6), wood, 0, 0.05, 0);
    const b = part(VIEW.shovel, BOX(0.15, 0.19, 0.012), steel, 0, -0.29, 0.01); b.rotation.x = 0.12; }
  VIEW.lamp = new THREE.Group(); { const L = lampModel('lantern'); L.scale.setScalar(1.3); VIEW.lamp.add(L); }
  for (const g of [VIEW.shovel, VIEW.lamp]) { g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); g.visible = false; VIEW.root.add(g); }
}
const _setupViewModels = setupViewModels;
setupViewModels = function (side) { _setupViewModels(side); digViewModels(side); };
const _giveLoadout = giveLoadout;
giveLoadout = function (L) { _giveLoadout(L); PL.weapons.shovel = { mag: 0, res: 0 }; PL.weapons.lamp = { mag: 5, res: 0 }; };
WSLOT.push('shovel', 'lamp');

function lampModel(kind) {
  const g = new THREE.Group();
  if (kind === 'candle') {
    part(g, CYL(0.022, 0.024, 0.13, 8), DIG_MAT.wax, 0, 0.065, 0);
    const f = part(g, new THREE.ConeGeometry(0.011, 0.04, 6), DIG_MAT.flame, 0, 0.155, 0); f.castShadow = false; g.userData.flame = f;
  } else {   // a hurricane lantern: tin base and top, a glass with the flame inside, a wire handle
    part(g, CYL(0.07, 0.075, 0.05, 10), DIG_MAT.tin, 0, 0.025, 0);
    const gl = part(g, CYL(0.05, 0.055, 0.13, 10), DIG_MAT.glass, 0, 0.115, 0); gl.castShadow = false; g.userData.flame = gl;
    part(g, new THREE.ConeGeometry(0.07, 0.05, 10), DIG_MAT.tin, 0, 0.205, 0);
    for (const s of [-1, 1]) part(g, CYL(0.006, 0.006, 0.2, 4), DIG_MAT.tin, s * 0.068, 0.12, 0);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.005, 4, 12, Math.PI), DIG_MAT.tin); h.position.y = 0.23; g.add(h);
  }
  return g;
}

// ---- building what was dug: a parapet or a dugout; type 0 parapet, 1 dugout, 2 lantern, 3 candle ----
function digSolid(x0, x1, z0, z1, y0, y1) {
  const b = solid(x0, x1, z0, z1, y0, y1, 'wall');
  for (let gx = Math.floor(b.x0 / BHS); gx <= Math.floor(b.x1 / BHS); gx++) for (let gz = Math.floor(b.z0 / BHS); gz <= Math.floor(b.z1 / BHS); gz++) { const k = gx * 10007 + gz; if (!BH.has(k)) BH.set(k, []); BH.get(k).push(b); }
  return b;
}
// a wall of earth L long and T thick along the direction (ax, az), standing on y0 up to y1; solid boxes follow it
// (one box when it lies along an axis, a row of small ones when it runs diagonally)
function digWall(D, cx, cz, ax, az, L, T, y0, y1, mat) {
  const g = new THREE.BoxGeometry(L, y1 - y0, T); g.rotateY(Math.atan2(-az, ax)); g.translate(cx, (y0 + y1) / 2, cz);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; D.g.add(m);
  if (Math.abs(ax) < 0.01 || Math.abs(az) < 0.01) {
    const hx = Math.abs(ax) * L / 2 + Math.abs(az) * T / 2, hz = Math.abs(az) * L / 2 + Math.abs(ax) * T / 2;
    D.solids.push(digSolid(cx - hx, cx + hx, cz - hz, cz + hz, y0, y1));
  } else {
    const n = Math.ceil(L / 0.7), s = T * 0.5;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, x = cx + ax * L * t, z = cz + az * L * t; D.solids.push(digSolid(x - s, x + s, z - s, z + s, y0, y1)); }
  }
}
function digBuild(type, x, y, z, yaw, remote) {
  if (!remote && typeof netLive === 'function' && netLive()) NET.ev.push(['dg', type, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +yaw.toFixed(3)]);
  if (type >= 2) return lampAdd(type === 3 ? 'candle' : 'lantern', x, y, z);
  if (DIG.list.length >= DIG.max) { const o = DIG.list.shift(); digRemove(o); hashBuildings(); }
  const D = { type, x, z, g: new THREE.Group(), solids: [] };
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const hs = pts => pts.map(([a, b]) => heightAt(x + rx * a + fx * b, z + rz * a + fz * b)), lo = pts => Math.min(...hs(pts)), hi = pts => Math.max(...hs(pts));
  if (type === 0) {
    // the parapet across your front, the spoil heaped on top
    // (measured from where you crouch behind it, so on a slope it still covers you and you still shoot over it standing)
    const P = [[-1.4, 0], [1.4, 0], [0, 0], [0, -1.25]], gy = lo(P), top = hi([[0, 0], [0, -1.25]]) + 1.05;
    digWall(D, x, z, rx, rz, 2.8, 0.9, gy - 0.5, top, MAT.earth);
    digWall(D, x + fx * 0.1, z + fz * 0.1, rx, rz, 2.5, 0.55, top, top + 0.25, MAT.earth);
  } else {
    // a dugout 3.6 wide and 3.4 deep: earth walls on three sides, a doorway in the face, a log roof under earth
    const P = [[-1.8, -1.7], [1.8, -1.7], [-1.8, 1.7], [1.8, 1.7], [0, 0], [0, -1.7]], gy = lo(P), top = hi(P) + 2.1;   // a man stands up anywhere under the roof
    digWall(D, x + fx * 1.7, z + fz * 1.7, rx, rz, 4.1, 0.5, gy - 0.5, top, MAT.earth);
    for (const s of [-1, 1]) {
      digWall(D, x + rx * s * 1.8, z + rz * s * 1.8, fx, fz, 3.4, 0.5, gy - 0.5, top, MAT.earth);
      digWall(D, x + rx * s * 1.35 - fx * 1.7, z + rz * s * 1.35 - fz * 1.7, rx, rz, 1.4, 0.5, gy - 0.5, top, MAT.earth);
      digWall(D, x + rx * s * 0.62 - fx * 1.62, z + rz * s * 0.62 - fz * 1.62, rx, rz, 0.16, 0.16, gy, top, MAT.wood);   // the door posts
    }
    digWall(D, x, z, rx, rz, 4.2, 4.0, top, top + 0.35, MAT.wood);
    digWall(D, x, z, rx, rz, 4.6, 4.4, top + 0.35, top + 0.95, MAT.earth);
  }
  scene.add(D.g); DIG.list.push(D); return D;
}
function digRemove(D) {
  scene.remove(D.g); D.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  for (const b of D.solids) { const i = BLD.indexOf(b); if (i >= 0) BLD.splice(i, 1); }
}
function lampAdd(kind, x, y, z) {
  if (DIG.lamps.length >= DIG.maxLamps) { const o = DIG.lamps.shift(); scene.remove(o.g); }
  const g = lampModel(kind); g.position.set(x, y, z); scene.add(g);
  const L = { kind, g, p: V3(x, y + (kind === 'candle' ? 0.16 : 0.12), z), ph: Math.random() * 100 }; DIG.lamps.push(L); return L;
}
// a new battle: nothing dug and no lamps left from the last one
function digClear() {
  for (const D of DIG.list) digRemove(D);
  for (const L of DIG.lamps) scene.remove(L.g);
  DIG.list.length = DIG.lamps.length = 0; DIG.kind = null; DIG.t = 0;
  for (const l of DIG.pool) l.intensity = 0;
  if (BLD.length) hashBuildings();
}

// ---- every frame on foot: digging and setting lamps down ----
function digUpdate(dt, B, busy, fx, fz, moving) {
  const W = PL.weapons[PL.w];
  if (PL.w === 'shovel') {
    if (!MOUSE.l && !MOUSE.r) DIG.lock = false;
    const want = busy || DIG.lock || !PL.onGround || PL.swim || moving > 0.6 ? null : MOUSE.l ? 'para' : MOUSE.r ? 'dug' : null;
    if (want !== DIG.kind) { DIG.kind = want; DIG.t = 0; }
    if (want) {
      DIG.t += dt * (PL.char && PL.char.fastTrap ? 1.4 : 1);
      const need = DIG_NEED[want], d = want === 'para' ? 1.25 : 3.1, x = B.pos.x + fx * d, z = B.pos.z + fz * d;
      if ((DIG.sndT -= dt) <= 0) {   // a stroke: the blade bites, earth flies
        DIG.sndT = 0.55;
        if (AU.ctx) burst(AU.master, anow(), 'lowpass', 520, 1, 0.16, 0.22);
        debris(V3(B.pos.x + fx * 0.9, heightAt(B.pos.x + fx * 0.9, B.pos.z + fz * 0.9) + 0.1, B.pos.z + fz * 0.9), 3, 2.2, 0.5);
      }
      if ((DIG.msgT -= dt) <= 0) { DIG.msgT = 0.2; HUD.msg(tr(want === 'para' ? 'digPara' : 'digDug') + ' ' + Math.min(99, Math.floor(DIG.t / need * 100)) + '%'); }
      if (DIG.t >= need) {
        DIG.t = 0; DIG.kind = null; DIG.lock = true;
        const why = digCheck(want, x, z);
        if (why) HUD.msg(tr(why));
        else { const step = want === 'para' ? Math.PI / 4 : Math.PI / 2; digBuild(want === 'para' ? 0 : 1, x, 0, z, Math.round(PL.yaw / step) * step); HUD.msg(tr(want === 'para' ? 'digParaOk' : 'digDugOk')); SND.clank(B.pos); }
      }
    }
  } else { DIG.kind = null; DIG.t = 0; }
  if (PL.w === 'lamp' && W && (MOUSE.l || MOUSE.r) && !busy && PL.fireT <= 0) {
    PL.fireT = 0.5;
    if (W.mag <= 0) { HUD.msg(tr('lampNone')); return; }
    // in front of your feet, but not through a wall: against a wall it stands at the foot of it
    const wall = rayBld(V3(B.pos.x, B.pos.y + 0.5, B.pos.z), V3(fx, 0, fz), 0.9), d = wall ? Math.max(0.15, wall.t - 0.2) : 0.9;
    const x = B.pos.x + fx * d, z = B.pos.z + fz * d; let y = heightAt(x, z);
    for (const b of bldNear(x, z)) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 > y && b.y1 < B.pos.y + 1.4) y = b.y1;   // on a parapet or a box
    W.mag--; digBuild(MOUSE.l ? 2 : 3, x, y + 0.01, z, 0); SND.click(); HUD.msg(tr(MOUSE.l ? 'lampSet' : 'candleSet'));
  }
}
// why the ground in front will not take a parapet or a dugout (or null if it will)
function digCheck(kind, x, z) {
  if (waterAt(x, z) - heightAt(x, z) > 0.3) return 'digWater';
  const n = normalAt(x, z, _v1); if (n.y < (kind === 'para' ? 0.8 : 0.88)) return 'digSteep';
  const r = kind === 'para' ? 1.4 : 2.3;
  for (const b of bldNear(x, z)) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 > heightAt(x, z) + 0.3 && !DIG.list.some(D => D.solids.includes(b) && D.type === 0 && kind === 'para')) return 'digBlocked';
  return null;
}
// the shovel swings while you dig
function digPose(g, dt) {
  if (PL.w !== 'shovel' || !g) return;
  if (DIG.kind) { const s = Math.sin(DIG.t / 0.55 * Math.PI * 2); g.position.set(0.2, -0.36 + s * 0.06, -0.55 - s * 0.08); g.rotation.x = -0.9 + s * 0.35; }
  else g.rotation.x = lerp(g.rotation.x, -0.35, Math.min(1, dt * 8));
}

// ---- the lamps: flame flicker; the real lights go to the lamps nearest the camera ----
function updateLamps(dt) {
  if (!DIG.lamps.length) return;
  const cp = camera.position;
  if ((DIG.poolT -= dt) <= 0) {
    DIG.poolT = 0.25;
    const near = DIG.lamps.filter(L => L.p.distanceToSquared(cp) < 90 * 90).sort((a, b) => a.p.distanceToSquared(cp) - b.p.distanceToSquared(cp));
    DIG.pool.forEach((l, i) => { l.lamp = near[i] || null; if (l.lamp) l.position.copy(l.lamp.p); else l.intensity = 0; });
  }
  const t = GAME.t || AT.t;
  for (const l of DIG.pool) if (l.lamp) {
    const L = l.lamp, f = 0.82 + 0.1 * Math.sin(t * 13 + L.ph) + 0.08 * Math.sin(t * 31 + L.ph * 2);
    if (L.kind === 'candle') { l.intensity = 1.1 * f; l.distance = 6; l.color.setHex(0xff9a3c); } else { l.intensity = 2.4 * f; l.distance = 12; l.color.setHex(0xffa850); }
  }
  for (const L of DIG.lamps) { const fl = L.g.userData.flame; if (fl && L.kind === 'candle') fl.scale.y = 0.85 + 0.3 * Math.abs(Math.sin(t * 9 + L.ph)); }
}

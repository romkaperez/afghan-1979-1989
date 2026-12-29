'use strict';
// ======================= THE SHOVEL AND THE LAMPS =======================
// Every soldier carries an entrenching shovel (slot 6) and a few lights (slot 7).
// The shovel digs into the ground. R picks what to dig, holding the left button digs it:
//   trench  - a pit 1.25 m deep across your front with the spoil heaped before it: crouch in it and you are below ground,
//             stand up and you look and shoot over the spoil; Space at its wall climbs out
//   dugout  - a room 2.3 m under the ground, a ramp down to it, a roof of logs under a heap of earth over it
//   room    - with the shovel inside a dugout, facing a wall: one more room behind it, as many as the ground allows;
//             or a corridor, a way down to a deeper level, one more way out (tunnel.js)
//   mound   - an earth parapet on the ground (no digging)
// The pits are real: the ground everyone walks on, bullets hit and grenades roll on is lower there (heightAt), and
// the ground's surface is cut open over the pits nearest the camera (a discard in the ground shader).
// Lights: the left button sets down a kerosene lantern, the right a candle, on the ground or on a mound; at night
// they light up a dugout. A few real lights follow the lamps nearest the camera, the rest only glow.
// Everything dug or set down goes to the other players over the network.
const DIG = { list: [], lamps: [], pool: [], kind: null, t: 0, lock: false, msgT: 0, sndT: 0, poolT: 0, max: 400, maxLamps: 80, mode: 'trench' };
const DIG_MODES = ['trench', 'dug', 'para'];
const DIG_NEED = { trench: 3.5, dug: 12, para: 2.5, room: 9 };   // seconds of digging
const DIG_TYPE = { para: 0, dug: 1, trench: 4, room: 8 };        // 2 and 3 are the lantern and the candle
const PIT_DEPTH = { trench: 1.25, dug: 2.4 };
const DIG_MAT = {
  glass: new THREE.MeshBasicMaterial({ color: 0xffd08a }),
  flame: new THREE.MeshBasicMaterial({ color: 0xffb347 }),
  wax: new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.6 }),
  tin: new THREE.MeshStandardMaterial({ color: 0x3c4436, roughness: 0.55, metalness: 0.6 }),
  pit: new THREE.MeshStandardMaterial({ map: MAT.earth.map, roughness: 1, color: 0xb09a78, side: THREE.DoubleSide }),
};
DIG_MAT.heap = new THREE.MeshStandardMaterial({ map: MAT.earth.map, roughness: 1, color: 0x7f8a78 });
DIG_MAT.wax.color.convertSRGBToLinear(); DIG_MAT.tin.color.convertSRGBToLinear();
// the real lights, made once so the shaders never recompile
for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa850, 0, 12, 2); scene.add(l); DIG.pool.push(l); }

// ---- the pits in the ground ----
// a pit is a rectangle: centre (cx, cz), axis (ax, az) along its length, half length hl, half width hw, depth d0 at
// the -hl end and d1 at the +hl end (a ramp); a roof is a box over a dugout's room you can also stand on
const PIT = { list: [], hash: new Map(), roofs: [], off: 0, upT: 0, N: 48 };
PIT.U = { pitN: { value: 0 }, pitR: { value: [] }, pitS: { value: [] } };
for (let i = 0; i < PIT.N; i++) { PIT.U.pitR.value.push(new THREE.Vector4()); PIT.U.pitS.value.push(new THREE.Vector4()); }
const pitKey = (x, z) => Math.floor(x / 4) * 10007 + Math.floor(z / 4);
function pitDepth(p, x, z) {
  const dx = x - p.cx, dz = z - p.cz, u = dx * p.ax + dz * p.az, v = -dx * p.az + dz * p.ax;
  if (u < -p.hl || u > p.hl || v < -p.hw || v > p.hw) return 0;
  return p.d0 + (p.d1 - p.d0) * (u + p.hl) / (2 * p.hl);
}
const pitIn = (p, x, z) => { const dx = x - p.cx, dz = z - p.cz, u = dx * p.ax + dz * p.az, v = -dx * p.az + dz * p.ax; return Math.abs(u) <= p.hl && Math.abs(v) <= p.hw; };
function pitHash() {
  PIT.hash.clear();
  for (const p of PIT.list) {
    const ex = Math.abs(p.ax) * p.hl + Math.abs(p.az) * p.hw, ez = Math.abs(p.az) * p.hl + Math.abs(p.ax) * p.hw;
    for (let gx = Math.floor((p.cx - ex) / 4); gx <= Math.floor((p.cx + ex) / 4); gx++) for (let gz = Math.floor((p.cz - ez) / 4); gz <= Math.floor((p.cz + ez) / 4); gz++) {
      const k = gx * 10007 + gz; if (!PIT.hash.has(k)) PIT.hash.set(k, []); PIT.hash.get(k).push(p);
    }
  }
}
// the ground as the map made it, and the ground with the pits dug in it (what everything else asks for)
const groundH = heightAt;
heightAt = function (x, z) {
  const g = groundH(x, z);
  if (PIT.off || !PIT.list.length) return PIT.off && PIT.veh ? g - trDepth(x, z) : g;   // vehicles go over trenches, but down into the pits dug for them (transport.js)
  const a = PIT.hash.get(pitKey(x, z)); if (!a) return g;
  let d = 0; for (const p of a) { if (p.cov && !PIT.deep) continue; const q = pitDepth(p, x, z); if (q > d) d = q; }
  return g - d;
};
// the drawn ground keeps its own shape: the pits are cut out of it in the shader, not out of its triangles
const _chunkMesh = chunkMesh;
chunkMesh = function (c, step) { PIT.off++; try { return _chunkMesh(c, step); } finally { PIT.off--; } };
{
  const obc = groundMat.onBeforeCompile;
  groundMat.onBeforeCompile = sh => {
    obc(sh); Object.assign(sh.uniforms, PIT.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPitW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPitW = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform int pitN; uniform vec4 pitR[${PIT.N}]; uniform vec4 pitS[${PIT.N}]; varying vec2 vPitW;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for (int i = 0; i < ${PIT.N}; i++) { if (i >= pitN) break;
          vec2 pd = vPitW - pitR[i].xy; float pu = dot(pd, pitR[i].zw), pv = dot(pd, vec2(-pitR[i].w, pitR[i].z));
          if (abs(pu) < pitS[i].x && abs(pv) < pitS[i].y) discard; }`);
  };
  groundMat.needsUpdate = true;
}
// the pits nearest the camera go to the shader
function pitUniforms() {
  const cp = camera.position, U = PIT.U;
  const open = PIT.list.filter(p => !p.cov), near = open.length <= PIT.N ? open : open.sort((a, b) => Math.hypot(a.cx - cp.x, a.cz - cp.z) - Math.hypot(b.cx - cp.x, b.cz - cp.z)).slice(0, PIT.N);
  near.forEach((p, i) => { U.pitR.value[i].set(p.cx, p.cz, p.ax, p.az); U.pitS.value[i].set(p.hl - 0.01, p.hw - 0.01, 0, 0); });
  U.pitN.value = near.length;
}
// the inside of the pits: a floor on the dug ground and walls of earth up to the ground outside (or to the floor of the
// next pit, so a trench runs into a dugout open), none where the next pit goes on at the same depth
function pitMesh(D) {
  if (D.pm) { D.g.remove(D.pm); D.pm.geometry.dispose(); D.pm = null; }
  const pos = [], uv = [];
  const tri = (a, b, c) => { for (const q of [a, b, c]) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (const p of D.pits) {
    const W = (u, v) => [p.cx + p.ax * u - p.az * v, p.cz + p.az * u + p.ax * v];
    // the floor
    const nu = Math.max(1, Math.ceil(p.hl * 2)), nv = Math.max(1, Math.ceil(p.hw * 2)), e = 0;
    const F = (i, j) => { const u = -p.hl + e + (2 * p.hl - 2 * e) * i / nu, v = -p.hw + e + (2 * p.hw - 2 * e) * j / nv, [x, z] = W(u, v), [sx, sz] = W(u * 0.9998, v * 0.9998); return [x, heightAt(sx, sz) + 0.01, z, x / 2.5, z / 2.5]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) quad(F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1));
    // the four walls, in pieces of half a metre
    for (const [u0, v0, u1, v1, ou, ov] of [[-p.hl, -p.hw, p.hl, -p.hw, 0, -1], [p.hl, p.hw, -p.hl, p.hw, 0, 1], [-p.hl, p.hw, -p.hl, -p.hw, -1, 0], [p.hl, -p.hw, p.hl, p.hw, 1, 0]]) {
      const L = Math.hypot(u1 - u0, v1 - v0);
      const ox = p.ax * ou - p.az * ov, oz = p.az * ou + p.ax * ov;
      const P = t => W(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t);
      // break the wall exactly where another pit begins and ends beside it, and every half metre
      const cuts = [0, 1]; for (let k = 1; k < Math.ceil(L / 0.5); k++) cuts.push(k / Math.ceil(L / 0.5));
      { const [ax0, az0] = P(0), [ax1, az1] = P(1);
        for (const q of PIT.list) if (q !== p) {
          const sx = ax0 + ox * 0.03 - q.cx, sz = az0 + oz * 0.03 - q.cz, ex = ax1 - ax0, ez = az1 - az0;
          let lo = 0, hi = 1;
          for (const [s, e, h] of [[sx * q.ax + sz * q.az, ex * q.ax + ez * q.az, q.hl], [-sx * q.az + sz * q.ax, -ex * q.az + ez * q.ax, q.hw]]) {
            if (Math.abs(e) < 1e-9) { if (Math.abs(s) > h) { lo = 1; hi = 0; } continue; }
            let a = (-h - s) / e, b = (h - s) / e; if (a > b) [a, b] = [b, a]; lo = Math.max(lo, a); hi = Math.min(hi, b);
          }
          if (lo < hi) { if (lo > 1e-4) cuts.push(lo); if (hi < 1 - 1e-4) cuts.push(hi); }
        } }
      cuts.sort((a, b) => a - b);
      for (let k = 0; k < cuts.length - 1; k++) {
        const ta = cuts[k], tb = cuts[k + 1]; if (tb - ta < 1e-4) continue;
        const ia = ta + (tb - ta) * 1e-3, ib = tb - (tb - ta) * 1e-3;   // sample just inside the piece, not on a cut
        const [x0, z0] = P(ta), [x1, z1] = P(tb), [y0x, y0z] = P(ia), [y1x, y1z] = P(ib);
        const b0 = heightAt(y0x - ox * 0.03, y0z - oz * 0.03), b1 = heightAt(y1x - ox * 0.03, y1z - oz * 0.03);
        const t0 = heightAt(y0x + ox * 0.03, y0z + oz * 0.03) + 0.02, t1 = heightAt(y1x + ox * 0.03, y1z + oz * 0.03) + 0.02;
        const s0 = ta * L / 2.5, s1 = tb * L / 2.5, wall = (a0, a1, c0, c1) => quad([x0, a0, z0, s0, a0 / 2.5], [x1, a1, z1, s1, a1 / 2.5], [x1, Math.max(c1, a1), z1, s1, c1 / 2.5], [x0, Math.max(c0, a0), z0, s0, c0 / 2.5]);
        const top = (x, z) => p.cov ? tnCeil(p, x - ox * 0.03, z - oz * 0.03) + 0.05 : groundH(x, z) + 0.02;   // under whole ground the wall ends at the ceiling
        if (t0 - b0 < 0.05 && t1 - b1 < 0.05) {   // the next pit goes on here; over a lower tunnel the earth goes on above its mouth
          const mx = (y0x + y1x) / 2 + ox * 0.03, mz = (y0z + y1z) / 2 + oz * 0.03, q = PIT.list.find(q => q !== p && q.cov && pitIn(q, mx, mz)); if (!q) continue;
          const c0 = tnCeil(q, y0x + ox * 0.03, y0z + oz * 0.03), c1 = tnCeil(q, y1x + ox * 0.03, y1z + oz * 0.03), e0 = top(y0x, y0z), e1 = top(y1x, y1z); if (e0 - c0 > 0.06 || e1 - c1 > 0.06) wall(c0, c1, e0, e1); continue;
        }
        if (p.cov) wall(b0, b1, Math.min(t0, top(y0x, y0z)), Math.min(t1, top(y1x, y1z))); else wall(b0, b1, t0, t1);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  D.pm = new THREE.Mesh(g, DIG_MAT.pit); D.pm.receiveShadow = D.pm.castShadow = true; D.g.add(D.pm);
}
// where a man stands: the dug ground, or the top of a dugout's roof if he is up on it
function pitGround(x, z, y) {
  let h = heightAt(x, z);
  for (const R of PIT.roofs) if (x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1 && y > R.y0 + 0.2) h = Math.max(h, R.cov ? groundH(x, z) : R.top);
  return h;
}
// the walls of a pit stop you walking out of it; Space climbs out
function pitStep(B, ox, oz) {
  const y = B.pos.y, h0 = pitGround(ox, oz, y), up = h => h - Math.max(h0, y);
  if (up(pitGround(B.pos.x, B.pos.z, y)) <= 0.55) return;
  if (KEY.Space && up(pitGround(B.pos.x, B.pos.z, y)) < 1.9) { B.pos.y = pitGround(B.pos.x, B.pos.z, y); PL.vy = 0; return; }
  if (up(pitGround(B.pos.x, oz, y)) <= 0.55) B.pos.z = oz;
  else if (up(pitGround(ox, B.pos.z, y)) <= 0.55) B.pos.x = ox;
  else { B.pos.x = ox; B.pos.z = oz; }
}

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
// R with the shovel in hand: what to dig
const _playerKey = playerKey;
playerKey = function (code) {
  if (code === 'KeyR' && GAME.state === 'play' && PL.w === 'shovel' && !PL.veh && !PL.ride && PL.body && PL.body.alive) {
    if (digRoomOf(PL.body.pos)) { DIG.sub = TN.modes[(TN.modes.indexOf(DIG.sub) + 1) % TN.modes.length]; DIG.kind = null; DIG.t = 0; SND.click(); HUD.msg(tr('dm_' + DIG.sub)); return; }
    DIG.mode = DIG_MODES[(DIG_MODES.indexOf(DIG.mode) + 1) % DIG_MODES.length]; DIG.kind = null; DIG.t = 0; SND.click(); HUD.msg(tr('dm_' + DIG.mode)); return;
  }
  _playerKey(code);
};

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

// ---- what was dug: type 0 mound, 1 dugout, 4 trench; 2 lantern, 3 candle ----
function digSolid(x0, x1, z0, z1, y0, y1) {
  const b = solid(x0, x1, z0, z1, y0, y1, 'wall'); if (y1 - Math.max(groundH((x0 + x1) / 2, (z0 + z1) / 2), y0) < 0.85 && !(x1 - x0 > 2.5 && z1 - z0 > 2.5)) b.low = true;   // (not the roof of a dugout)
  for (let gx = Math.floor(b.x0 / BHS); gx <= Math.floor(b.x1 / BHS); gx++) for (let gz = Math.floor(b.z0 / BHS); gz <= Math.floor(b.z1 / BHS); gz++) { const k = gx * 10007 + gz; if (!BH.has(k)) BH.set(k, []); BH.get(k).push(b); }
  return b;
}
// a wall of earth L long and T thick along the direction (ax, az), standing on y0 up to y1; solid boxes follow it
// (one box when it lies along an axis, a row of small ones when it runs diagonally)
function digWall(D, cx, cz, ax, az, L, T, y0, y1, mat) {
  let g;
  if (y1 - y0 < 0.7) {   // loose earth: a rounded, lumpy heap
    g = new THREE.CylinderGeometry(1, 1, 1, 10, 9); g.rotateZ(Math.PI / 2); const P = g.attributes.position, U = g.attributes.uv, H = y1 - y0;
    for (let i = 0; i < P.count; i++) {
      const a = P.getX(i), e = Math.sqrt(Math.max(0, 1 - (2 * a) ** 4)), n = 1 + 0.16 * Math.sin(a * 17 + cx * 3 + P.getZ(i) * 2) + 0.1 * Math.sin(a * 41 + cz), y = P.getY(i) * H * 0.98 * e * n, z = P.getZ(i) * T * 0.75 * e * n;
      P.setXYZ(i, a * (L + 0.3), y, z); U.setXY(i, a * L / 2.2, (y + z) / 2.2);
    }
    g.computeVertexNormals(); g.rotateY(Math.atan2(-az, ax)); g.translate(cx, y0 + 0.02, cz); mat = DIG_MAT.heap;
  } else { g = new THREE.BoxGeometry(L, y1 - y0, T); g.rotateY(Math.atan2(-az, ax)); g.translate(cx, (y0 + y1) / 2, cz); }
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
  if (type === 2 || type === 3) return lampAdd(type === 3 ? 'candle' : 'lantern', x, y, z);
  if (DIG.list.length >= DIG.max) { const o = DIG.list.shift(); digRemove(o); hashBuildings(); }
  const D = { type, x, z, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null };
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const hs = pts => pts.map(([a, b]) => groundH(x + rx * a + fx * b, z + rz * a + fz * b)), lo = pts => Math.min(...hs(pts)), hi = pts => Math.max(...hs(pts));
  const pit = (cx, cz, ax, az, hl, hw, d0, d1) => { const p = { cx, cz, ax, az, hl, hw, d0, d1, D }; D.pits.push(p); PIT.list.push(p); return p; };
  if (type === 0) {
    // a mound across your front, the spoil heaped on top
    // (measured from where you crouch behind it, so on a slope it still covers you and you still shoot over it standing)
    const P = [[-1.4, 0], [1.4, 0], [0, 0], [0, -1.25]], gy = lo(P), top = hi([[0, 0], [0, -1.25]]) + 1.05;
    digWall(D, x, z, rx, rz, 2.8, 0.9, gy - 0.5, top, MAT.earth);
    digWall(D, x + fx * 0.1, z + fz * 0.1, rx, rz, 2.5, 0.55, top, top + 0.25, MAT.earth);
  } else if (type === 4) {
    // a trench 3 m long and 1.2 wide across your front; the spoil goes up in a low heap along its far edge
    pit(x, z, rx, rz, 1.5, 0.6, PIT_DEPTH.trench, PIT_DEPTH.trench);
    const mx = x + fx * 1.45, mz = z + fz * 1.45;   // a step back from the edge, room to climb out in front
    if (!PIT.list.some(p => p.D !== D && pitIn(p, mx, mz))) { const g = groundH(mx, mz); digWall(D, mx, mz, rx, rz, 3.0, 0.5, g - 0.25, g + 0.3, MAT.earth); }
  } else if (type === 8) digRoom(D, x, z, rx, rz, fx, fz, pit, hi);
  else {
    // a dugout: a room 3.4 x 3.2 dug 2.3 m down, a ramp of 3 m down to it from where you stand, a roof of logs
    // under a heap of earth over the room
    pit(x, z, rx, rz, 1.7, 1.6, PIT_DEPTH.dug, PIT_DEPTH.dug).room = true;
    pit(x - fx * 3.1, z - fz * 3.1, fx, fz, 1.5, 0.6, 0, PIT_DEPTH.dug);
    const s = hi([[-1.7, -1.6], [1.7, -1.6], [-1.7, 1.6], [1.7, 1.6], [0, 0]]);
    // the roof reaches 0.25 past the room on three sides and stops at the room's edge over the ramp, so you walk in upright
    const cs = [[-1.95, -1.6], [1.95, -1.6], [-1.95, 1.85], [1.95, 1.85]].map(([a, b]) => [x + rx * a + fx * b, z + rz * a + fz * b]);
    const R = { x0: Math.min(...cs.map(c => c[0])), x1: Math.max(...cs.map(c => c[0])), z0: Math.min(...cs.map(c => c[1])), z1: Math.max(...cs.map(c => c[1])), y0: s - 0.25, top: s + 0.6 };
    const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, wx = R.x1 - R.x0, wz = R.z1 - R.z0;
    const logs = new THREE.BoxGeometry(wx, 0.3, wz); logs.translate(cx, s - 0.1, cz);
    const heap = new THREE.BoxGeometry(wx + 0.3, 0.55, wz + 0.3); heap.translate(cx, s + 0.32, cz);
    for (const [g, m] of [[logs, MAT.wood], [heap, MAT.earth]]) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; D.g.add(o); }
    // earth banked up against the roof on three sides, and the walls of the room carried up to the logs, so on a slope nothing shows daylight
    { const ps = [], uvs = [], top = s + 0.58, W = (a, b, y) => { const px = x + rx * a + fx * b, pz = z + rz * a + fz * b; return [px, y === undefined ? groundH(px, pz) - 0.12 : y, pz]; };
      const Q = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) { ps.push(...q); uvs.push((q[0] + q[1] * 0.5) / 2.5, (q[2] + q[1] * 0.5) / 2.5); } };
      const strip = (f0, f1, n = 4) => { for (let i = 0; i < n; i++) Q(f0(i / n), f0((i + 1) / n), f1((i + 1) / n), f1(i / n)); };
      for (const e of [-1, 1]) {
        strip(t => W(e * 2.1, lerp(-1.62, 2, t), top), t => W(e * 3.3, lerp(-1.9, 3.2, t)));
        strip(t => W(e * 1.71, lerp(-1.6, 1.6, t), s - 0.05), t => W(e * 1.71, lerp(-1.6, 1.6, t)));
        Q(W(e * 1.7, -1.62, top), W(e * 2.1, -1.62, top), W(e * 3.3, -1.9), W(e * 1.7, -1.62));
      }
      strip(t => W(lerp(-2.1, 2.1, t), 2, top), t => W(lerp(-3.3, 3.3, t), 3.2)); strip(t => W(lerp(-1.7, 1.7, t), 1.61, s - 0.05), t => W(lerp(-1.7, 1.7, t), 1.61));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals();
      const o = new THREE.Mesh(g, DIG_MAT.pit); o.castShadow = o.receiveShadow = true; D.g.add(o); }
    D.solids.push(digSolid(R.x0, R.x1, R.z0, R.z1, R.y0, s + 0.05)); D.roofs.push(R); PIT.roofs.push(R);
  }
  scene.add(D.g); DIG.list.push(D);
  if (D.pits.length) {   // the new pit and the ones beside it get their walls again (openings where they meet)
    pitHash();
    for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 16) pitMesh(E);
    PIT.upT = 0;
  }
  return D;
}
// ---- one more room of a dugout, wall to wall with the last one: the wall between them goes ----
function digRoom(D, x, z, rx, rz, fx, fz, pit, hi) {
  const s = hi([[-1.7, -1.6], [1.7, -1.6], [-1.7, 1.6], [1.7, 1.6], [0, 0]]), W = (a, b) => [x + rx * a + fx * b, z + rz * a + fz * b];
  const next = (a, b) => { const [px, pz] = W(a, b); return PIT.list.some(p => p.room && pitIn(p, px, pz)); }, wood = MAT.wood;
  const open = [[1, 0, 1.7, 1.6], [-1, 0, 1.7, 1.6], [0, 1, 1.6, 1.7], [0, -1, 1.6, 1.7]].map(q => [...q, next(q[0] * 2.2, q[1] * 2.2)]);
  pit(x, z, rx, rz, 1.7, 1.6, PIT_DEPTH.dug, PIT_DEPTH.dug).room = true;
  const c = [W(-1.95, -1.85), W(1.95, 1.85)], R = { x0: Math.min(c[0][0], c[1][0]), x1: Math.max(c[0][0], c[1][0]), z0: Math.min(c[0][1], c[1][1]), z1: Math.max(c[0][1], c[1][1]), y0: s - 0.25, top: s + 0.6 };
  const add = (w, h, d, m, px, py, pz) => { const g = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(g, m); g.translate(px, py, pz); o.castShadow = o.receiveShadow = true; D.g.add(o); }, k = 0.012 * (1 + DIG.list.length % 5), wx = R.x1 - R.x0, wz = R.z1 - R.z0;
  add(wx, 0.3, wz, wood, x, s - 0.1 - k, z); add(wx + 0.3, 0.55, wz + 0.3, MAT.earth, x, s + 0.32 - k, z);   // (a hair lower than the roofs beside it: no flicker where they overlap)
  const ps = [], uv = [], quad = (...q) => { for (const i of [0, 1, 2, 0, 2, 3]) { ps.push(...q[i]); uv.push((q[i][0] + q[i][1] * 0.5) / 2.5, (q[i][2] + q[i][1] * 0.5) / 2.5); } };
  const P = (a, b, y) => { const [px, pz] = W(a, b); return [px, y === undefined ? groundH(px, pz) - 0.12 : y, pz]; };
  for (const [n, m, hn, ht, op] of open) {
    const at = (o, t, y) => P(n ? n * o : t, n ? t : m * o, y);   // o out of the room, t along the wall
    if (op) {   // the opening: two posts and a beam across under the logs
      for (const e of [-1, 1]) { const [px, pz] = W(n ? n * hn : e * (ht - 0.12), n ? e * (ht - 0.12) : m * hn), y0 = groundH(px, pz) - PIT_DEPTH.dug - 0.05; add(0.17, s - y0, 0.17, wood, px, (s + y0) / 2, pz); }
      const [bx, bz] = W(n * hn, m * hn), al = Math.abs(n ? fx : rx) > 0.5; add(al ? ht * 2 : 0.2, 0.2, al ? 0.2 : ht * 2, wood, bx, s - 0.33, bz); continue;
    }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 2 - 1, b = (i + 1) / 4 * 2 - 1; quad(at(hn + 0.4, a * (ht + 0.4), s + 0.57), at(hn + 0.4, b * (ht + 0.4), s + 0.57), at(hn + 1.6, b * (ht + 1.6)), at(hn + 1.6, a * (ht + 1.6))); quad(at(hn + 0.01, a * ht, s - 0.05), at(hn + 0.01, b * ht, s - 0.05), at(hn + 0.01, b * ht), at(hn + 0.01, a * ht)); }
  }
  if (ps.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, DIG_MAT.pit); o.castShadow = o.receiveShadow = true; D.g.add(o); }
  D.solids.push(digSolid(R.x0, R.x1, R.z0, R.z1, R.y0, s + 0.05)); D.roofs.push(R); PIT.roofs.push(R);
}
// the room of a dugout you stand in, and where the next one goes from the way you look
const DIG_ROOMS = 10;
const digRoomOf = p => PIT.list.find(q => (q.room || q.pas) && pitIn(q, p.x, p.z) && p.y < groundH(p.x, p.z) - 1) || null;
function digNext(p, fx, fz) {
  const u = fx * p.ax + fz * p.az, v = -fx * p.az + fz * p.ax, a = Math.abs(u) > Math.abs(v) ? Math.sign(u) * p.hl * 2 : 0, b = a ? 0 : Math.sign(v) * p.hw * 2;
  return { x: p.cx + p.ax * a - p.az * b, z: p.cz + p.az * a + p.ax * b, yaw: Math.atan2(-p.az, p.ax) };
}
function digRoomCheck(x, z, yaw) {
  if (waterAt(x, z) - groundH(x, z) > -0.3) return 'digWater';
  const e = 1.5, n = _v1.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); if (n.y < 0.85) return 'digSteep';
  if (Math.abs(x - roadX(z)) < 8) return 'digRoad';
  if (PIT.list.filter(p => p.room && !p.cov && Math.hypot(p.cx - x, p.cz - z) < 16).length >= DIG_ROOMS) return 'digMany';
  const c = Math.cos(yaw), s = Math.sin(yaw); for (const a of [-1.5, 0, 1.5]) for (const b of [-1.4, 0, 1.4]) { const px = x + c * a - s * b, pz = z - s * a - c * b; if (groundH(px, pz) - heightAt(px, pz) > 0.1) return 'digMeets'; }   // the ramp, a trench or another room is there already
  const g = groundH(x, z); for (const b of bldNear(x, z)) if (x + 1.9 > b.x0 && x - 1.9 < b.x1 && z + 1.9 > b.z0 && z - 1.9 < b.z1 && b.y1 > g + 0.3 && !DIG.list.some(D => D.solids.includes(b))) return 'digBlocked';
  return null;
}
function digRemove(D) {
  scene.remove(D.g); D.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  for (const b of D.solids) { const i = BLD.indexOf(b); if (i >= 0) BLD.splice(i, 1); }
  if (D.pits.length) { PIT.list = PIT.list.filter(p => p.D !== D); pitHash(); }
  if (D.roofs.length) PIT.roofs = PIT.roofs.filter(R => !D.roofs.includes(R));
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
  PIT.list = []; PIT.roofs = []; PIT.hash.clear(); PIT.U.pitN.value = 0;
  for (const l of DIG.pool) l.intensity = 0;
  if (BLD.length) hashBuildings();
}

// ---- every frame on foot: digging and setting lamps down ----
function digUpdate(dt, B, busy, fx, fz, moving) {
  const W = PL.weapons[PL.w];
  if (PL.w === 'shovel') {
    if (!MOUSE.l) DIG.lock = false;
    const here = PL.w === 'shovel' ? digRoomOf(B.pos) : null, mode = here ? DIG.sub : DIG.mode, want = busy || DIG.lock || !PL.onGround || PL.swim || moving > 0.6 || !MOUSE.l ? null : mode;
    if (want !== DIG.kind) { DIG.kind = want; DIG.t = 0; DIG.sndT = 0.28; }
    if (want) {
      DIG.t += dt * (PL.char && PL.char.fastTrap ? 1.4 : 1);
      const need = DIG_NEED[want], d = want === 'para' ? 1.25 : want === 'trench' || want === 'punji' ? 1.3 : want === 'pool' ? 2 : want === 'veh' ? 10 : want === 'vdug' ? 16.5 : want === 'med' ? 1.9 : 4.8, x = B.pos.x + fx * d, z = B.pos.z + fz * d;
      if ((DIG.sndT -= dt) <= 0) {   // a stroke: the blade bites, earth flies
        DIG.sndT = DIG_STROKE;
        if (AU.ctx) burst(AU.master, anow(), 'lowpass', 520, 1, 0.16, 0.22);
        debris(V3(B.pos.x + fx * 0.9, heightAt(B.pos.x + fx * 0.9, B.pos.z + fz * 0.9) + 0.1, B.pos.z + fz * 0.9), 3, 2.2, 0.5);
      }
      const T = { trench: 'digTrench', dug: 'digDug', para: 'digPara', room: 'digRoom', cor: 'digCor', down: 'digDown', exit: 'digExit', pool: 'digPool', punji: 'digPunji', veh: 'digVeh', vdug: 'digVdug', med: 'digMed' };
      if ((DIG.msgT -= dt) <= 0) { DIG.msgT = 0.2; HUD.msg(tr(T[want]) + ' ' + Math.min(99, Math.floor(DIG.t / need * 100)) + '%'); }
      if (DIG.t >= need) {
        DIG.t = 0; DIG.kind = null; DIG.lock = true;
        const shel = want === 'med' && !here && vdAt(B.pos), room = here || shel && shel.D.pits[0];
        if (room) { const no = want === 'med' ? wdBedDig(room, B.pos, fx, fz) : tnDig(here, want, B.pos, fx, fz); HUD.msg(tr(no || T[want] + 'Ok')); if (!no) SND.clank(B.pos); return; }
        const step = want === 'dug' || want === 'vdug' ? Math.PI / 2 : Math.PI / 4, yaw = Math.round(PL.yaw / step) * step;
        const why = digCheck(want, x, z, yaw) || (want === 'punji' && groundH(x, z) - heightAt(x, z) > 0.1 ? 'digMeets' : null);
        if (why) HUD.msg(tr(why));
        else { if (want === 'punji') tpDig(x, z, PL.side, PL.body); else digBuild(DIG_TYPE[want], x, 0, z, yaw); HUD.msg(tr(T[want] + 'Ok')); SND.clank(B.pos); }
      }
    }
  } else { DIG.kind = null; DIG.t = 0; }
  if (PL.w === 'lamp' && W && (MOUSE.l || MOUSE.r) && !busy && PL.fireT <= 0) {
    PL.fireT = 0.5;
    if (W.mag <= 0) { HUD.msg(tr('lampNone')); return; }
    // in front of your feet, but not through a wall: against a wall it stands at the foot of it
    const wall = rayBld(V3(B.pos.x, B.pos.y + 0.5, B.pos.z), V3(fx, 0, fz), 0.9);
    let d = wall ? Math.max(0.15, wall.t - 0.2) : 0.9;
    for (let s = 0.2; s <= d; s += 0.1) if (heightAt(B.pos.x + fx * s, B.pos.z + fz * s) > B.pos.y + 0.5) { d = Math.max(0.15, s - 0.2); break; }   // nor into the wall of a pit
    const x = B.pos.x + fx * d, z = B.pos.z + fz * d; let y = heightAt(x, z);
    for (const b of bldNear(x, z)) if (b.room) y = vlFloor(x, z, y); else if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 > y && b.y1 < B.pos.y + 1.4) y = b.y1;   // on a mound or a box
    W.mag--; digBuild(MOUSE.l ? 2 : 3, x, y + 0.01, z, 0); SND.click(); HUD.msg(tr(MOUSE.l ? 'lampSet' : 'candleSet'));
  }
}
// why the ground in front will not take it (or null if it will)
function digCheck(kind, x, z, yaw) {
  if (waterAt(x, z) - groundH(x, z) > -0.3) return 'digWater';
  const e = 1.5, n = _v1.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize();   // the slope of the ground as it was, not of the pits beside
  if (n.y < (kind === 'para' ? 0.8 : 0.85)) return 'digSteep';
  if (kind !== 'para' && Math.abs(x - roadX(z)) < 8) return 'digRoad';
  const r = kind === 'para' ? 1.4 : kind === 'trench' || kind === 'punji' ? 1.6 : 2.6, g = groundH(x, z);
  for (const b of bldNear(x, z)) {
    if (!(x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) || b.y1 < g + 0.3) continue;
    const own = DIG.list.find(D => D.solids.includes(b));
    if (own && (own.type === 0 || own.type === 4)) continue;   // mounds and spoil heaps do not stop the next one
    return 'digBlocked';
  }
  for (const R of PIT.roofs) if (!R.cov && x + r > R.x0 && x - r < R.x1 && z + r > R.z0 && z - r < R.z1) return 'digBlocked';
  return null;
}
// the shovel swings while you dig
// (k: 1 as the blade bites, -1 at the top of the stroke, in step with the sound; the earth on the blade is thrown aside)
const DIG_STROKE = 0.9;
function digPose(g, dt) {
  if (PL.w !== 'shovel' || !g) return;
  const f = 1 - DIG.sndT / DIG_STROKE, k = DIG.kind ? Math.cos(f * 6.283) : 0, on = DIG.kind ? 1 : 0, th = on * Math.max(0, Math.sin(f * 6.283)), e = Math.min(1, dt * 16);
  if (g.userData.dirt) g.userData.dirt.visible = !!DIG.kind && f > 0.06 && f < 0.42;
  if (on) g.position.set(lerp(g.position.x, 0.13 - th * 0.05, e), lerp(g.position.y, -0.27 - k * 0.07, e), lerp(g.position.z, -0.5 - k * 0.1, e));
  g.rotation.set(lerp(g.rotation.x, on ? 0.1 - k * 0.62 : 0.62, on ? e : Math.min(1, dt * 24)), lerp(g.rotation.y, 0.28 + th * 0.25, e), lerp(g.rotation.z, on ? th * 0.7 : 0.12, e));
}

// ---- every frame: the pits cut in the ground near the camera; the lamps flicker and the real lights go to the
// lamps nearest the camera ----
function updateLamps(dt) {
  if (PIT.list.length && (PIT.upT -= dt) <= 0) { PIT.upT = 0.25; pitUniforms(); }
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

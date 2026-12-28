'use strict';
// ======================= UNDER THE DUGOUT =======================
// With the shovel inside a dugout R picks what to dig from the wall you face: a room, a corridor (4 m), a way down to the
// next level (2.4 m deeper, four levels in all) or one more way out to the surface. What lies under whole ground is "cov":
// the ground above is not cut open and carries people and vehicles as before, so heightAt counts such a pit only for
// those who are down there (PIT.deep). digBuild types 11 corridor, 12 way down, 13 way out, 14 deep room;
// y carries the length and the depth: L * 100 + d.
const TN = { L: 4, W: 0.6, max: 9.6, modes: ['room', 'cor', 'down', 'exit', 'pool'], type: { cor: 11, down: 12, exit: 13 } };
DIG.sub = 'room'; Object.assign(DIG_NEED, { cor: 6, down: 8, exit: 10 });
// rough boards: eight to a tile, each of its own shade, with grain, knots and dark gaps
const TN_WOOD = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, map: canvasTex(512, 512, c => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 8; i++) {
    const y = i * 64, k = 0.72 + r() * 0.4; c.fillStyle = `rgb(${120 * k | 0},${88 * k | 0},${56 * k | 0})`; c.fillRect(0, y, 512, 64);
    for (let j = 0; j < 26; j++) { const a = y + r() * 62, d = (r() - 0.5) * 7; c.strokeStyle = r() < 0.6 ? `rgba(48,30,16,${0.12 + r() * 0.25})` : `rgba(196,154,104,${0.08 + r() * 0.14})`; c.lineWidth = 0.6 + r() * 1.6; c.beginPath(); c.moveTo(0, a); c.bezierCurveTo(170, a + d, 340, a - d, 512, a); c.stroke(); }
    for (let j = 0; j < 2; j++) { const a = r() * 512, b = y + 14 + r() * 36; c.fillStyle = 'rgba(44,26,14,.6)'; c.beginPath(); c.ellipse(a, b, 5 + r() * 5, 3 + r() * 3, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(18,10,5,.92)'; c.fillRect(0, y, 512, 3); const e = r() * 512; c.fillRect(e, y, 3, 64); c.fillStyle = 'rgba(20,16,14,.9)'; for (const q of [-9, 11]) for (const w of [16, 46]) c.fillRect((e + q + 512) % 512, y + w, 4, 4);
  }
}) }); TN_WOOD.map.wrapS = TN_WOOD.map.wrapT = THREE.RepeatWrapping; TN_WOOD.map.anisotropy = 4;
const tnUnder = p => groundH(p.x, p.z) - p.y > 1;
const tnDeep = (on, f) => { const was = PIT.deep; PIT.deep = on; try { return f(); } finally { PIT.deep = was; } };
// the ceiling over a covered pit: 2.3 m over its floor, but never less than 0.4 m of earth above it
// (the depth along the pit's own length, not pitDepth: a corner may fall a hair outside it by rounding)
const tnCeil = (p, x, z) => { const u = clamp(((x - p.cx) * p.ax + (z - p.cz) * p.az) / p.hl, -1, 1), d = p.d0 + (p.d1 - p.d0) * (u + 1) / 2; return groundH(x, z) - d + Math.min(2.3, d - 0.4); };

// ---- who is under the ground ----
const _tnPlayer = updatePlayer;
updatePlayer = function (dt) { const B = PL.body; PIT.deep = !!(B && B.alive && !PL.veh && !PL.ride && !PL.armor && PIT.list.length && tnUnder(B.pos)); _tnPlayer(dt); };
const _tnMan = updateMan;
updateMan = function (u, dt) { return PIT.list.length ? tnDeep(tnUnder(u.pos), () => _tnMan(u, dt)) : _tnMan(u, dt); };
const _tnRay = rayGround;
rayGround = function (o, d, m) { return PIT.list.length ? tnDeep(tnUnder(o), () => _tnRay(o, d, m)) : _tnRay(o, d, m); };
const _tnNormal = normalAt;   // the slope of a hill, not of the walls down here
normalAt = function (x, z, out) { if (!PIT.deep) return _tnNormal(x, z, out); PIT.off++; try { return _tnNormal(x, z, out); } finally { PIT.off--; } };
const _tnWater = waterAt;     // a floor below the level of the sea is not the sea
waterAt = function (x, z) { if (!PIT.deep) return _tnWater(x, z); PIT.off++; try { return _tnWater(x, z); } finally { PIT.off--; } };
const _tnGrass = updateGrass; updateGrass = function (dt, p) { tnDeep(false, () => _tnGrass(dt, p)); };
const _tnMesh = pitMesh; pitMesh = function (D) { return tnDeep(true, () => { _tnMesh(D); if (D.pits.some(p => p.cov)) tnTimber(D); }); };
const _tnClear = digClear; digClear = function () { _tnClear(); PIT.deep = false; DIG.sub = 'room'; };
// down there you keep a hand's breadth from the walls: with the face right against one the eye would look through it
function tnGap(p, dx, dz, m) { for (let s = 0.05; s <= m; s += 0.05) if (heightAt(p.x + dx * s, p.z + dz * s) > p.y + 0.55) return s - 0.05; return m; }
const _tnStep = pitStep;
pitStep = function (B, ox, oz) {
  _tnStep(B, ox, oz); if (!PIT.deep || KEY.Space) return;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.cos(a), dz = Math.sin(a), g = tnGap(B.pos, dx, dz, 0.3); if (g < 0.29) { const x = B.pos.x - dx * (0.3 - g), z = B.pos.z - dz * (0.3 - g); if (heightAt(x, z) < B.pos.y + 0.55) { B.pos.x = x; B.pos.z = z; } } }
};
// a trench or a dugout does not break into a tunnel from above
const _tnCheck = digCheck;
digCheck = function (kind, x, z, yaw) {
  const no = _tnCheck(kind, x, z, yaw); if (no || kind === 'para') return no;
  if (kind === 'pool') for (const a of [-1.3, 0, 1.3]) for (const b of [-1.3, 0, 1.3]) if (groundH(x + a, z + b) - heightAt(x + a, z + b) > 0.1) return 'digMeets';
  const r = kind === 'dug' ? 5 : 1.8; for (const p of PIT.list) if (p.cov) { const u = Math.abs((x - p.cx) * p.ax + (z - p.cz) * p.az), v = Math.abs(-(x - p.cx) * p.az + (z - p.cz) * p.ax); if (u < p.hl + r && v < p.hw + r) return 'digMeets'; }
  return null;
};

// ---- the pieces of each kind: [from, to, depth there, depth here, covered] along the way from the wall ----
function tnPlan(type, L, d) {
  if (type === 11) return [[0, L, d, d, true]];
  if (type === 12) return [[0, L, d, d + 2.4, true]];
  const a = d > 2.45 ? 0.5 + (d - 2.4) / 0.65 : 0, P = d > 2.45 ? [[0, 0.5, d, d, true], [0.5, a, d, 2.4, true]] : [];
  P.push([a, a + 1, 2.4, 2.4, true], [a + 1, a + 1.6, 2.4, 2.4, false], [a + 1.6, a + 4.6, 2.4, 0, false]); return P;
}
function tnBuild(type, x, y, z, yaw) {
  const L = Math.floor(y / 100 + 0.0001), len = L / 100, d = +(y - L * 100).toFixed(2), fx = Math.round(-Math.sin(yaw)), fz = Math.round(-Math.cos(yaw)), rx = -fz, rz = fx;
  if (DIG.list.length >= DIG.max) { digRemove(DIG.list.shift()); hashBuildings(); }
  const D = { type, k6: type, yy: y, x, z, yaw, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null };
  const add = (cx, cz, ax, az, hl, hw, d0, d1, o) => { const p = Object.assign({ cx, cz, ax, az, hl, hw, d0, d1, D }, o); D.pits.push(p); PIT.list.push(p); return p; };
  if (type === 14) add(x, z, rx, rz, 1.7, 1.6, d, d, { room: true, cov: true });
  else for (const [a, b, d0, d1, cov] of tnPlan(type, len, d)) add(x + fx * (a + b) / 2, z + fz * (a + b) / 2, fx, fz, (b - a) / 2, TN.W, d0, d1, cov ? { pas: true, cov: true } : { out: true });
  for (const p of D.pits) if (p.cov) tnRoof(D, p);
  scene.add(D.g); DIG.list.push(D); pitHash();
  for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 26) pitMesh(E);
  PIT.upT = 0; return D;
}
// beams, posts and steps, put up again whenever something is dug beside: a post stands only against earth, and over an
// opening the ends of the beams lie on a girder between two posts at its corners
function tnTimber(D) {
  if (D.tm) { D.g.remove(D.tm); D.tm.geometry.dispose(); } const gs = [];
  for (const p of D.pits) if (p.cov) {
    const W = (u, v) => [p.cx + p.ax * u - p.az * v, p.cz + p.az * u + p.ax * v], box = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.rotateY(Math.atan2(-p.az, p.ax)); g.translate(x, y, z); gs.push(g); };   // w along the way
    const at = (u, v) => { const [x, z] = W(u, v), c = tnCeil(p, x, z), f = groundH(x, z) - pitDepth(p, x, z); return [x, z, c, f]; }, post = (u, v, w) => { const [x, z, c, f] = at(u, v); box(w, c - f, w, x, (c + f) / 2, z); };
    const open = (u, v) => { const [x, z] = W(u, v); return PIT.list.some(q => q !== p && !q.pool && pitIn(q, x, z)); }, k = Math.max(1, Math.round(p.hl * 2 / 1.3)), hv = p.hw - (p.room ? 0.08 : 0.05);
    for (let i = 0; i < k; i++) {
      const u = -p.hl + 2 * p.hl * (i + 0.5) / k, [x, z, c] = at(u, 0); box(0.14, 0.12, p.hw * 2, x, c - 0.05, z);
      for (const e of [-1, 1]) if (![-0.12, 0, 0.12].some(d => open(u + d, e * (p.hw + 0.06)))) post(u, e * hv, 0.1);
    }
    if (p.room) for (const e of [-1, 1]) {
      let a = null, b = null; for (let u = -p.hl + 0.05; u < p.hl; u += 0.1) if (open(u, e * (p.hw + 0.06))) { if (a === null) a = u; b = u; } if (a === null) continue;
      const [x, z, c] = at(0, e * hv); box(p.hl * 2 - 0.04, 0.16, 0.12, x, c - 0.18, z); for (const u of [-p.hl + 0.07, p.hl - 0.07]) post(u, e * hv, 0.12);
    }
    if (p.d0 !== p.d1) for (let u = -p.hl + 0.2; u < p.hl; u += 0.4) { const [x, z, , f] = at(u, 0); box(0.06, 0.1, p.hw * 1.9, x, f, z); }
  }
  D.tm = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(gs), MAT.wood); D.tm.castShadow = D.tm.receiveShadow = true; D.g.add(D.tm);
}
// the boards over a covered pit and the solid earth over them
function tnRoof(D, p) {
  const W = (u, v) => [p.cx + p.ax * u - p.az * v, p.cz + p.az * u + p.ax * v], n = Math.max(1, Math.ceil(p.hl * 2 / 0.6)), m = p.room ? 4 : 1, ps = [], uv = [];
  const C = (i, j) => { const [x, z] = W(-p.hl + 2 * p.hl * i / n, -p.hw + 2 * p.hw * j / m); return [x, tnCeil(p, x, z), z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const q of [C(i, j), C(i + 1, j), C(i + 1, j + 1), C(i, j), C(i + 1, j + 1), C(i, j + 1)]) { ps.push(...q); uv.push((q[0] * p.az - q[2] * p.ax) / 1.4, (q[0] * p.ax + q[2] * p.az) / 1.4); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, TN_WOOD); o.castShadow = o.receiveShadow = true; D.g.add(o); }
  const q = p.room ? 2 : n;
  for (let i = 0; i < q; i++) {
    const a = -p.hl + 2 * p.hl * i / q, b = -p.hl + 2 * p.hl * (i + 1) / q, K = [[a, -p.hw], [a, p.hw], [b, -p.hw], [b, p.hw]].map(([u, v]) => { const [x, z] = W(u * 0.9999, v * 0.9999); return [x, z, tnCeil(p, x, z), groundH(x, z)]; });
    const x0 = Math.min(...K.map(c => c[0])), x1 = Math.max(...K.map(c => c[0])), z0 = Math.min(...K.map(c => c[1])), z1 = Math.max(...K.map(c => c[1])), y0 = Math.max(...K.map(c => c[2])), y1 = Math.max(y0 + 0.05, Math.min(...K.map(c => c[3])) - 0.05);
    const s = digSolid(x0, x1, z0, z1, y0, y1), R = { x0, x1, z0, z1, y0, top: y1, cov: true }; delete s.low; D.solids.push(s); D.roofs.push(R); PIT.roofs.push(R);
  }
}
const _tnBuild = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type < 11 || type > 16) return _tnBuild(type, x, y, z, yaw, remote);
  if (remote && DIG.list.some(D => D.k6 === type && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1 && Math.abs(D.yaw - yaw) < 0.1)) return null;
  x = +x.toFixed(4); z = +z.toFixed(4); yaw = +yaw.toFixed(4); if (!remote && typeof netLive === 'function' && netLive()) NET.ev.push(['dg', type, x, y, z, yaw]);
  return type > 14 ? tnBath(type, x, y, z, yaw) : tnBuild(type, x, y, z, yaw);
};

// ---- digging from where you stand: the wall you face ----
function tnFrom(p, B, fx, fz) {
  const u = fx * p.ax + fz * p.az, v = -fx * p.az + fz * p.ax, bu = (B.x - p.cx) * p.ax + (B.z - p.cz) * p.az, bv = -(B.x - p.cx) * p.az + (B.z - p.cz) * p.ax, al = Math.abs(u) > Math.abs(v), s = Math.sign(al ? u : v) || 1;
  if (p.pas && !al && p.d0 !== p.d1) return null;   // not from the side of the stairs
  const c = (q, h) => clamp(q, -Math.max(0, h - 0.65), Math.max(0, h - 0.65)), U = al ? s * p.hl : c(bu, p.hl), V = al ? c(bv, p.hw) : s * p.hw, hx = Math.round(al ? p.ax * s : -p.az * s), hz = Math.round(al ? p.az * s : p.ax * s);
  return { x: p.cx + p.ax * U - p.az * V, z: p.cz + p.az * U + p.ax * V, fx: hx, fz: hz, yaw: Math.atan2(-hx, -hz), d: +(al && s > 0 ? p.d1 : p.d0).toFixed(2) };
}
// is there room for a piece of a way: r to the sides of it
function tnFree(S, a, b, r, cov, dep) {
  const rx = -S.fz, rz = S.fx;
  for (let t = a; t <= b + 1e-6; t += 0.25) for (const e of [-r, 0, r]) {
    const x = S.x + S.fx * t + rx * e, z = S.z + S.fz * t + rz * e, g = groundH(x, z), d = dep(t); if (Math.abs(x) > WORLD.play || Math.abs(z) > WORLD.play) return 'digBlocked';
    if (t > a + 0.1 && g - heightAt(x, z) > 0.1) return 'digMeets';
    if (waterAt(x, z) - g > -0.3) return 'digWater'; if (tnWet(x, z, g - d)) return 'digWet';
    if (!cov && Math.abs(x - roadX(z)) < 7) return 'digRoad';
    for (const q of bldNear(x, z)) if (x > q.x0 - 0.1 && x < q.x1 + 0.1 && z > q.z0 - 0.1 && z < q.z1 + 0.1) {
      const own = DIG.list.find(D => D.solids.includes(q)); if (cov ? !own && q.y0 < g - 0.4 && q.y1 > g - d : q.y1 > g + 0.3 && !(own && own.type === 0)) return 'digBlocked';
    }
  }
  return null;
}
function tnWet(x, z, y) {   // the ground water beside the sea and the river
  if (MAP.sea) return x > MAP.sea.x(z) - 90 && y < MAP.sea.y; return !!AT.wl && Math.abs(x - riverX(z)) < 90 && riverD(x, z) < RIV.edge + 12 && y < waterLevel(z);
}
function tnDig(p, what, B, fx, fz) {   // null when it is dug, or why not
  return tnDeep(true, () => {
    if (what === 'pool' && !p.room) return 'digPoolRoom'; const S = tnFrom(p, B, fx, fz); if (!S && what !== 'pool') return 'digSide';
    if (S && PIT.list.filter(q => q.cov && Math.hypot(q.cx - S.x, q.cz - S.z) < 40).length > 60) return 'digMany';
    if (what === 'pool') {
      if (TN.pools.some(q => Math.hypot(q.x - p.cx, q.z - p.cz) < 1)) return 'digPoolHas';
      digBuild(16, p.cx, p.d0, p.cz, Math.atan2(-p.az, p.ax)); return null;
    }
    if (what === 'room') {
      if (S.d < 2.45) { const q = p.room ? digNext(p, fx, fz) : { x: S.x + S.fx * 1.6, z: S.z + S.fz * 1.6, yaw: S.yaw }, no = digRoomCheck(q.x, q.z, q.yaw); if (no) return no; digBuild(8, q.x, 0, q.z, q.yaw); return null; }
      if (p.room) {   // wall to wall with the last one, in one grid
        const q = digNext(p, fx, fz), h = Math.abs(S.fx * p.ax + S.fz * p.az) > 0.5 ? [p.hl, p.hw] : [p.hw, p.hl], C = { ...S, x: q.x - S.fx * h[0], z: q.z - S.fz * h[0] }, no = tnFree(C, 0.1, h[0] * 2 - 0.1, h[1] - 0.1, true, () => S.d);
        if (no) return no; digBuild(14, q.x, S.d, q.z, q.yaw); return null;
      }
      let no = null; for (const e of [0, 0.5, -0.5, 1, -1]) {   // something is in the way on one side: the room moves over to the other
        const Q = { ...S, x: S.x - S.fz * e, z: S.z + S.fx * e }, n = tnFree(Q, 0.1, 3.3, 1.7, true, () => S.d); no = no || n; if (!n) { digBuild(14, Q.x + S.fx * 1.6, S.d, Q.z + S.fz * 1.6, S.yaw); return null; }
      } return no;
    }
    if (what === 'cor') {   // it stops where it comes out into something dug at the same depth
      let L = TN.L; for (let t = 0.6; t <= TN.L + 0.3; t += 0.05) { const x = S.x + S.fx * t, z = S.z + S.fz * t; if (groundH(x, z) - heightAt(x, z) > 0.1) { if (Math.abs(groundH(x, z) - heightAt(x, z) - S.d) > 0.05) return 'digMeets'; L = +t.toFixed(2); break; } }
      const no = tnFree(S, 0.1, L - (L < TN.L ? 0.3 : 0), 0.75, true, () => S.d); if (no) return no; digBuild(11, S.x, Math.round(L * 100) * 100 + S.d, S.z, S.yaw); return null;
    }
    if (what === 'down') {
      if (S.d + 2.4 > TN.max + 0.01) return 'digDeepest'; const no = tnFree(S, 0.1, TN.L + 0.2, 0.75, true, t => S.d + 0.6 * t); if (no) return no;
      digBuild(12, S.x, TN.L * 10000 + S.d, S.z, S.yaw); return null;
    }
    for (const [a, b, d0, d1, cov] of tnPlan(13, 0, S.d)) { const no = tnFree(S, Math.max(0.1, a), b + (d1 ? 0 : 0.6), 0.75, cov, t => d0 + (d1 - d0) * (t - a) / (b - a)); if (no) return no; }
    digBuild(13, S.x, S.d, S.z, S.yaw); return null;
  });
}

// ---- a pool to wash the dust off: 15 dug in the open, half a metre deep; 16 a tub of planks in a room of a dugout (y: its depth) ----
TN.pools = []; DIG_MODES.push('pool'); DIG_NEED.pool = 6; DIG_TYPE.pool = 15;
const TN_WATER = new THREE.MeshStandardMaterial({ color: 0x3f7f86, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.72 }); TN_WATER.color.convertSRGBToLinear();
function tnBath(type, x, y, z, yaw) {
  const tub = type === 16, h = tub ? 0.8 : 1.1, c = Math.cos(yaw), s = Math.sin(yaw), W = (a, b) => [x + c * a + s * b, z - s * a + c * b], gs = [];
  const D = { type, k6: type, yy: y, x, z, yaw, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null };
  if (!tub) { const p = { cx: x, cz: z, ax: c, az: -s, hl: h, hw: h, d0: 0.5, d1: 0.5, pool: true, D }; D.pits.push(p); PIT.list.push(p); pitHash(); }
  const K = [[-h, -h], [h, -h], [-h, h], [h, h]].map(([a, b]) => groundH(...W(a, b)) - y), f = tub ? Math.max(...K) : Math.min(...K), top = tub ? f + 0.42 : f - 0.08;
  { const g = new THREE.PlaneGeometry(h * 2, h * 2); g.rotateX(-Math.PI / 2); g.rotateY(yaw); g.translate(x, top, z); const o = new THREE.Mesh(g, TN_WATER); o.receiveShadow = true; o.renderOrder = 1; D.g.add(o); }
  for (const [a, b, l, q] of [[0, -h, h * 2 + 0.1, 0], [0, h, h * 2 + 0.1, 0], [-h, 0, h * 2 + 0.1, 1], [h, 0, h * 2 + 0.1, 1]]) {   // planks round it
    const [px, pz] = W(a, b), g = new THREE.BoxGeometry(l, tub ? 0.62 : 0.22, tub ? 0.06 : 0.16); g.rotateY(yaw + (q ? Math.PI / 2 : 0)); g.translate(px, tub ? f + 0.2 : groundH(px, pz), pz); gs.push(g);
  }
  const o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(gs), MAT.wood); o.castShadow = o.receiveShadow = true; D.g.add(o);
  scene.add(D.g); DIG.list.push(D); TN.pools.push({ x, z, c, s, h, y: f - (tub ? 0 : 0.5), D });
  if (!tub) { for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 16) pitMesh(E); PIT.upT = 0; } return D;
}
const tnPool = p => TN.pools.some(q => { const a = p.x - q.x, b = p.z - q.z; return Math.abs(a * q.c - b * q.s) < q.h && Math.abs(a * q.s + b * q.c) < q.h && Math.abs(p.y - q.y) < 0.9; });
const _tnGone = digRemove; digRemove = function (D) { _tnGone(D); TN.pools = TN.pools.filter(q => q.D !== D); };
const tnLevel = p => Math.max(1, Math.round((groundH(p.x, p.z) - p.y) / 2.4));

Object.assign(NUKE_STR.ru, { dm_room: 'комната', dm_cor: 'коридор', dm_down: 'спуск ниже', dm_exit: 'выход наверх', dm_pool: 'бассейн', digPool: 'Делаешь бассейн…', digPoolOk: 'Бассейн готов: зайди в воду, чтобы смыть пыль', digPoolRoom: 'Купель ставится только в комнате', digPoolHas: 'Здесь уже есть купель', digRoomHint: 'R — комната, коридор, спуск, выход или бассейн · лицом к стене держи ЛКМ', digCor: 'Копаешь коридор…', digCorOk: 'Коридор готов', digDown: 'Копаешь вниз…', digDownOk: 'Спуск готов: внизу копай дальше', digExit: 'Копаешь выход…', digExitOk: 'Выход наверх готов', digSide: 'Из спуска копай только с его конца', digDeepest: 'Глубже нельзя: это четвёртый ярус', digLvl: 'ярус', digWet: 'Здесь грунтовые воды: копай дальше от реки и моря' });
Object.assign(NUKE_STR.uk, { dm_room: 'кімната', dm_cor: 'коридор', dm_down: 'спуск нижче', dm_exit: 'вихід нагору', dm_pool: 'басейн', digPool: 'Робиш басейн…', digPoolOk: 'Басейн готовий: зайди у воду, щоб змити пил', digPoolRoom: 'Купіль ставиться лише в кімнаті', digPoolHas: 'Тут уже є купіль', digRoomHint: 'R — кімната, коридор, спуск, вихід або басейн · обличчям до стіни тримай ЛКМ', digCor: 'Копаєш коридор…', digCorOk: 'Коридор готовий', digDown: 'Копаєш униз…', digDownOk: 'Спуск готовий: унизу копай далі', digExit: 'Копаєш вихід…', digExitOk: 'Вихід нагору готовий', digSide: 'Зі спуску копай лише з його кінця', digDeepest: 'Глибше не можна: це четвертий ярус', digLvl: 'ярус', digWet: 'Тут ґрунтові води: копай далі від річки й моря' });
Object.assign(NUKE_STR.en, { dm_room: 'room', dm_cor: 'corridor', dm_down: 'way down', dm_exit: 'way out', dm_pool: 'pool', digPool: 'Making a pool…', digPoolOk: 'The pool is ready: step into the water to wash the dust off', digPoolRoom: 'A tub needs a room', digPoolHas: 'There is a tub here already', digRoomHint: 'R — room, corridor, way down, way out or pool · face a wall and hold LMB', digCor: 'Digging a corridor…', digCorOk: 'The corridor is ready', digDown: 'Digging down…', digDownOk: 'The way down is ready: dig on from the bottom', digExit: 'Digging a way out…', digExitOk: 'The way out is ready', digSide: 'On the stairs you can dig only from the end', digDeepest: 'No deeper: this is the fourth level', digLvl: 'level', digWet: 'Ground water here: dig further from the river and the sea' });

'use strict';
// ======================= CRATERS =======================
// A shell or a bomb that bursts on the ground leaves a real hole with a ring of thrown-out earth round it: the ground everyone walks on and
// bullets hit is lower there (heightAt), so a man can lie down in it. The drawn ground is cut open over the holes in its shader (as over the pits
// of dig.js) and one mesh with a fixed slot for every crater draws them all in one call, with the ground's own material: no seam at the edge.
// R is the radius of the crest of the ring, d the depth; the hole itself is Q0 of R wide.
const CRT = { L: [], hash: new Map(), bloom: new Uint8Array(65536), max: 140, N: 48, C: 8, Q0: 0.765, Q1: 1.7, Q2: 2.4, SEG: 28, CL: 14, off: 0, veh: 0, on: false, dirty: [], free: [], grT: 0 };
CRT.RINGS = [0.2, 0.4, 0.58, 0.7, CRT.Q0, 0.86, 1, 1.2, 1.45, CRT.Q1, CRT.Q2]; CRT.NV = 1 + CRT.RINGS.length * CRT.SEG + CRT.CL * 6; CRT.NI = (CRT.SEG + (CRT.RINGS.length - 1) * CRT.SEG * 2 + CRT.CL * 8) * 3;
CRT.U = { crN: { value: 0 }, crP: { value: Array.from({ length: CRT.N }, () => new THREE.Vector3()) } };
const crKey = (i, j) => i * 10007 + j, crBit = k => ((k * 40503) >>> 3) & 65535;
function crNear(x, z) { const k = crKey(Math.floor(x / CRT.C), Math.floor(z / CRT.C)); return CRT.bloom[crBit(k)] ? CRT.hash.get(k) : undefined; }
// how much a crater lifts (the ring) or lowers (the hole) the ground at a point
function crShape(c, x, z) {
  const dx = x - c.x, dz = z - c.z, r2 = dx * dx + dz * dz; if (r2 >= c.o2) return 0; const q = Math.sqrt(r2) / c.R, h = c.d * 0.16;
  const v = q < 1 ? -c.d + (c.d + h) * q * q * (3 - 2 * q) : h * (1 - (q - 1) / (CRT.Q1 - 1)) ** 2; return v > 0 ? v * (1 + 0.4 * Math.sin(3 * Math.atan2(dz, dx) + c.s)) : v;
}
const _crH = heightAt;
heightAt = function (x, z) {
  const g = _crH(x, z); if (!CRT.on || CRT.off) return g; const a = crNear(x, z); if (!a) return g;
  let v = 0; for (const c of a) v += crShape(c, x, z); return g + (CRT.veh ? v * 0.5 : v);   // a hull bridges a hole, it does not drop to its bottom
};
{ const f = chunkMesh; chunkMesh = function (c, s) { CRT.off++; try { return f(c, s); } finally { CRT.off--; } };
  const p = placeVeh; placeVeh = function (u, dt) { CRT.veh++; try { return p(u, dt); } finally { CRT.veh--; } };
  const d = driveVeh; driveVeh = function (u, a, b, dt) { CRT.veh++; try { return d(u, a, b, dt); } finally { CRT.veh--; } }; }

// ---- the look ----
const crCut = (m, key, own) => { const f = m.onBeforeCompile; m.onBeforeCompile = sh => {
  f(sh); Object.assign(sh.uniforms, CRT.U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vCrW;${own ? ' attribute float hole; varying float vCrO;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvCrW = (modelMatrix * vec4(transformed, 1.0)).xz;${own ? ' vCrO = hole;' : ''}`);
  if (own) sh.fragmentShader = sh.fragmentShader.replace(/for \(int i = 0;[^]*?discard; \}/, '');
  // a hole is cut out of the ground, of the road and of the thrown-out earth of every larger crater beside it, but not out of its own mesh
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform int crN; uniform vec3 crP[${CRT.N}]; varying vec2 vCrW;${own ? ' varying float vCrO;' : ''}`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfor (int k = 0; k < ${CRT.N}; k++) { if (k >= crN) break; vec2 cd = vCrW - crP[k].xy; if (dot(cd, cd) < crP[k].z${own ? ' && crP[k].z < vCrO * 0.9995' : ''}) discard; }`);
}; m.customProgramCacheKey = () => 'crater' + key; m.needsUpdate = true; };   // (without a key of its own three.js would give all three the same program)
{
  const mat = groundMat.clone(); mat.onBeforeCompile = groundMat.onBeforeCompile; crCut(mat, 1, true); mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2;
  crCut(groundMat, 2); crCut(roadMat, 3);
  const g = CRT.geo = new THREE.BufferGeometry(), nv = CRT.NV * CRT.max, idx = new Uint32Array(CRT.NI * CRT.max), S = CRT.SEG; let n = 0;
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['splat', 3], ['tint', 4], ['hole', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nv * s), s).setUsage(THREE.DynamicDrawUsage));
  for (let c = 0; c < CRT.max; c++) {
    const b = c * CRT.NV; for (let i = 0; i < S; i++) idx.set([b, b + 1 + (i + 1) % S, b + 1 + i], (n += 3) - 3);
    for (let r = 1; r < CRT.RINGS.length; r++) for (let i = 0; i < S; i++) { const p = b + 1 + (r - 1) * S, q = p + S, j = (i + 1) % S; idx.set([p + i, p + j, q + i, p + j, q + j, q + i], (n += 6) - 6); }
    for (let k = 0; k < CRT.CL; k++) { const v = b + 1 + CRT.RINGS.length * S + k * 6; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.set([v + 4, v + j, v + i, v + 5, v + i, v + j], (n += 6) - 6); } }
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, CRT.NI);
  CRT.mesh = new THREE.Mesh(g, mat); CRT.mesh.frustumCulled = false; CRT.mesh.receiveShadow = true; scene.add(CRT.mesh);
  for (let i = CRT.max - 1; i >= 0; i--) CRT.free.push(i);
}
// how deep in burnt, thrown-out earth a point is: 0 untouched, 1 covered; and how near the middle it is
function crEarth(x, z, out) {
  let w = 0, m = 0; const a = crNear(x, z);
  if (a) for (const c of a) { const dx = x - c.x, dz = z - c.z, q = Math.hypot(dx, dz) / c.R; if (q >= CRT.Q2) continue; const t = Math.atan2(dz, dx), e = 1.75 + 0.28 * Math.sin(5 * t + c.s * 3) + 0.24 * Math.sin(9 * t + c.s * 7); w = Math.max(w, 1 - smooth(e - 0.6, e + 0.12, q)); m = Math.max(m, 1 - smooth(0.1, 0.95, q)); }
  out[0] = w; out[1] = m; return out;
}
const _crW = [0, 0], _crN = V3();
function crVert(k, x, y, z, n, lump) {
  const A = CRT.geo.attributes, sp = A.splat.array, ti = A.tint.array, j = k * 4;
  A.position.array.set([x, y, z], k * 3); A.normal.array.set([n.x, n.y, n.z], k * 3); A.uv.array.set([x / 9, z / 9 + (lump || 0)], k * 2);
  CRT.off++; try { groundAttr(x, z, y, MAP, sp, ti, k); } finally { CRT.off--; }
  crEarth(x, z, _crW); const w = lump ? 1 : _crW[0], m = _crW[1], b = lump ? 0.62 : 0.64 - 0.36 * m;   // damp fresh earth, burnt black in the middle
  ti[j] = lerp(ti[j], b * 0.8, w); ti[j + 1] = lerp(ti[j + 1], b * 0.92, w); ti[j + 2] = lerp(ti[j + 2], b * 0.95, w); ti[j + 3] *= 1 - w; for (let i = 0; i < 3; i++) sp[k * 3 + i] = lerp(sp[k * 3 + i], i ? 0 : 1, w);
}
function crMesh(c) {
  const S = CRT.SEG, b = c.slot * CRT.NV, up = c.R > 6 ? 0.05 : 0.02; let k = b;
  const put = (x, z, q) => { const e = Math.max(0.12, c.R * 0.07), n = _crN.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); crVert(k++, x, heightAt(x, z) + (q > CRT.Q0 ? up : 0), z, n); };
  put(c.x, c.z, 0); for (const q of CRT.RINGS) for (let i = 0; i < S; i++) { const a = i / S * 6.28318; put(c.x + Math.cos(a) * q * c.R, c.z + Math.sin(a) * q * c.R, q); }
  const R = i => { const s = Math.sin(c.s * 91.7 + i * 47.3) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < CRT.CL; i++) {   // clods of earth on the ring and round it
    const a = R(i) * 6.28, q = 0.8 + R(i + 40) * 1.1, x = c.x + Math.cos(a) * q * c.R, z = c.z + Math.sin(a) * q * c.R, s = (0.04 + 0.07 * R(i + 80) ** 2) * Math.min(c.R, 5) ** 0.6, y = heightAt(x, z) + s * 0.25;
    for (let j = 0; j < 6; j++) { const t = j * 1.5708 + R(i + 9) * 3, h = j > 3 ? (j === 4 ? 0.75 : -0.7) : (R(i * 5 + j) - 0.5) * 0.5, r = j > 3 ? 0.15 : 0.8 + 0.5 * R(i * 7 + j), nx = Math.cos(t) * r, nz = Math.sin(t) * r; crVert(k++, x + nx * s, y + h * s, z + nz * s, _crN.set(j > 3 ? 0 : nx, h + 0.15, j > 3 ? 0 : nz).normalize(), 0.07 * j + 0.01); }
  }
  CRT.geo.attributes.hole.array.fill(crHole(c), b, b + CRT.NV); crFlush(c.slot);
}
const crHole = c => (c.R * CRT.Q0 * 1.04) ** 2;
function crFlush(s) { CRT.lo = Math.min(CRT.lo ?? s, s); CRT.hi = Math.max(CRT.hi ?? s, s); }
function crUpload() {
  if (CRT.lo === undefined) return; const o = CRT.lo * CRT.NV, n = (CRT.hi - CRT.lo + 1) * CRT.NV;
  for (const k in CRT.geo.attributes) { const a = CRT.geo.attributes[k]; a.updateRange.offset = o * a.itemSize; a.updateRange.count = n * a.itemSize; a.needsUpdate = true; }
  CRT.lo = CRT.hi = undefined; let top = 0; for (const c of CRT.L) top = Math.max(top, c.slot + 1); CRT.geo.setDrawRange(0, Math.max(1, top) * CRT.NI);
}

// ---- a new one ----
function crHash() {
  CRT.hash.clear(); CRT.bloom.fill(0); CRT.on = CRT.L.length > 0;
  for (const c of CRT.L) { const e = c.R * CRT.Q2, C = CRT.C; for (let i = Math.floor((c.x - e) / C); i <= Math.floor((c.x + e) / C); i++) for (let j = Math.floor((c.z - e) / C); j <= Math.floor((c.z + e) / C); j++) { const k = crKey(i, j); if (!CRT.hash.has(k)) { CRT.hash.set(k, []); CRT.bloom[crBit(k)] = 1; } CRT.hash.get(k).push(c); } }
}
function crOut(c) { const i = CRT.L.indexOf(c); if (i < 0) return; CRT.L.splice(i, 1); CRT.free.push(c.slot); CRT.geo.attributes.position.array.fill(0, c.slot * CRT.NV * 3, (c.slot + 1) * CRT.NV * 3); crFlush(c.slot); crRedo(c); }
const crRedo = c => { for (const o of CRT.L) if (Math.hypot(o.x - c.x, o.z - c.z) < (o.R + c.R) * CRT.Q2 && !CRT.dirty.includes(o)) CRT.dirty.push(o); };
function crRoom(x, z, R) { if (ctPave(x, z, R)) return false;   // not in water, not on a runway, not under a house, not over a trench
  const g = _crH(x, z), A = MAP.airfield; if (waterAt(x, z) > g - 0.5 || aeroAt(x, z, 1) || A && Math.abs(x - A.x - 50) < 34 && Math.abs(z - A.z) < A.len / 2) return false;
  for (let i = 0; i < 6; i++) { const X = x + Math.cos(i * 1.05) * R, Z = z + Math.sin(i * 1.05) * R; if (waterAt(X, Z) > _crH(X, Z) - 0.3) return false; }
  const e = R * 1.15; for (let X = x - e; X <= x + e + 0.01; X += Math.max(e, 0.5)) for (let Z = z - e; Z <= z + e + 0.01; Z += Math.max(e, 0.5)) for (const b of bldNear(X, Z)) if (x + e > b.x0 && x - e < b.x1 && z + e > b.z0 && z - e < b.z1 && b.y0 < g + 1.5 && b.y1 > g + 0.45) return false;
  for (const p of PIT.list) if (Math.hypot(p.cx - x, p.cz - z) < e + Math.hypot(p.hl, p.hw)) return false; return true;
}
function crAdd(x, z, R, s = (Math.abs(x * 7.13 + z * 3.71)) % 6.28) {
  if (!MAP || !isFinite(x + z + R)) return false; R = clamp(R, 0.5, 45);
  for (const o of CRT.L.slice()) { const D = Math.hypot(o.x - x, o.z - z); if (D > Math.max(o.R, R) * 0.6) continue; if (o.R >= R) { if (o.g0 && o.R < o.g0 * 1.25) { const q = o.R * 1.05; x = o.x; z = o.z; s = o.s; R = q; const g0 = o.g0; if (!crRoom(x, z, R)) return true; crOut(o); return crPut(x, z, R, s, g0); } return true; } crOut(o); }   // a second shell into the same hole widens it a little
  if (!crRoom(x, z, R)) return false; return crPut(x, z, R, s, R);
}
function crPut(x, z, R, s, g0) {
  if (!CRT.free.length) { const p = camera.position; let o = CRT.L.find(c => c.R < 6 && Math.hypot(c.x - p.x, c.z - p.z) > 140) || CRT.L[0]; crOut(o); }
  R *= 1 + 0.03 * ((s * 97.3) % 1);   // no two are quite alike (the smaller one cuts the larger)
  const c = { x, z, R, d: R > 20 ? R * 0.27 : R * 0.4, s, g0, o2: (R * CRT.Q1) ** 2, slot: CRT.free.pop(), sm: 6 + R * 2 }, was = []; for (const u of UNITS) if (!isAir(u) && Math.hypot(u.pos.x - x, u.pos.z - z) < R * CRT.Q1) was.push([u, u.pos.y - heightAt(u.pos.x, u.pos.z)]);
  CRT.L.push(c); crHash(); CRT.dirty.push(c); crRedo(c);
  for (const [u, h] of was) if (h < 0.6 && !u.inVeh && u !== PL.body) { u.pos.y = heightAt(u.pos.x, u.pos.z) + h; if (u.kind === 'veh') { u.pos.y = _crH(u.pos.x, u.pos.z) + (heightAt(u.pos.x, u.pos.z) - _crH(u.pos.x, u.pos.z)) * 0.5 + h; } u.root.position.y = u.pos.y; }   // those who stood or lay there go down with the ground
  for (const m of SCORCH.list) if (m && Math.hypot(m.position.x - x, m.position.z - z) < R * 1.3) m.scale.set(0.001, 0.001, 1);
  CRT.grT = 0.15; return true;
}
// the size of the hole from the size of the blast: a tank shell 2 m across, a 122 mm shell 4, a FAB-500 11, a FAB-9000 30
function crBlast(p, size, radius, dmg, kind) {
  if (size < 1.4 || dmg < 150 || size === 9 || p.y - heightAt(p.x, p.z) > 0.25 + size * 0.1) return false;   // (9: the ODAB burns in the air)
  return crAdd(p.x, p.z, 0.47 * size ** 1.25 * (kind === 'mine' ? 0.65 : radius < 7 ? 0.6 : 1) * (size >= 14 ? 1.2 : 1));
}
{ let mute = false; const s = scorch; scorch = function (p, r) { if (!mute) s(p, r); };
  const b = blast; blast = function (p, size, radius, dmg, from, kind = 'blast') { const at = p.clone(), was = mute; mute = mute || crBlast(at, size, radius, dmg, kind); try { return b(p, size, radius, dmg, from, kind); } finally { mute = was; } };
  const n = nkBoom; nkBoom = function (at, by, show) { n(at, by, show); if (!show) for (const R of [40, 26, 15]) if (crAdd(at.x, at.z, R)) break; };
  const d = digBuild; digBuild = function (t, x, ...a) { const z = a[1]; for (const c of CRT.L.slice()) if (Math.hypot(c.x - x, c.z - z) < c.R * CRT.Q1 + 3.5) crOut(c); crHash(); return d(t, x, ...a); };   // the diggers level the spot first
  const k = digClear; digClear = function () { k(); crClear(); }; const m = buildMap; buildMap = function (...a) { crClear(); return m(...a); };
  const g = grCell; grCell = function (L, i, j) { const c = g(L, i, j); if (!c || !CRT.on) return c; const a = crNear(c.x, c.z); if (a) for (const o of a) if ((c.x - o.x) ** 2 + (c.z - o.z) ** 2 < o.R * o.R * 2.1) return null; return c; }; }
function crClear() { for (const c of CRT.L) { CRT.free.push(c.slot); CRT.geo.attributes.position.array.fill(0, c.slot * CRT.NV * 3, (c.slot + 1) * CRT.NV * 3); crFlush(c.slot); } CRT.L.length = CRT.dirty.length = 0; crHash(); CRT.U.crN.value = 0; }

// ---- every frame ----
const _crD = V3(), _crS = [];
function crTick(dt) {
  if (CRT.dirty.length) { for (let i = 0; i < 2 && CRT.dirty.length; i++) { const c = CRT.dirty.pop(); if (CRT.L.includes(c)) crMesh(c); } }
  crUpload(); if (!CRT.on) return;
  for (const c of CRT.L) if (c.sm > 0) { c.sm -= dt; if (c.dist < 350 && Math.random() < dt * 5 * fxCut()) SMOKE.add(c.x + rand(-0.4, 0.4) * c.R, _crH(c.x, c.z) - c.d * 0.6, c.z + rand(-0.4, 0.4) * c.R, rand(-0.2, 0.2) + 0.3, rand(0.5, 1.3), rand(-0.2, 0.2), rand(2, 4), 0.4 * c.R ** 0.6, 1.6 * c.R ** 0.6, 0x5a5148, 0x9a9284, 0.22, 0, 0.5, -0.05); }   // it smokes for a while
  if (CRT.grT > 0 && (CRT.grT -= dt) <= 0) for (const L of [GR.near, GR.far]) if (L) L.cx = 1e9;
}
function crCuts() {   // when the camera is in its place for this frame
  if (!CRT.on) { CRT.U.crN.value = 0; return; }
  const p = camera.position; camera.getWorldDirection(_crD); _crS.length = 0;   // the holes that take the most room on the screen are cut out of the ground
  for (const c of CRT.L) { const x = c.x - p.x, y = _crH(c.x, c.z) - p.y, z = c.z - p.z, D = Math.sqrt(x * x + y * y + z * z); c.dist = D; if (CRT.dirty.includes(c) && !c.up || x * _crD.x + y * _crD.y + z * _crD.z < -c.R * 2) continue; c.up = true; c.k = D / c.R; _crS.push(c); }
  _crS.sort((a, b) => a.k - b.k); const n = Math.min(_crS.length, CRT.N); for (let i = 0; i < n; i++) { const c = _crS[i]; CRT.U.crP.value[i].set(c.x, c.z, crHole(c)); } CRT.U.crN.value = n;
}
{ const f = updatePlayer; updatePlayer = function (dt) { f(dt); crTick(dt); }; const r = renderFrame; renderFrame = function (dt) { crCuts(); return r(dt); }; }

// ---- the soldiers of the computer use them: one under fire goes into the nearest hole, shoots over its edge for a while and goes on ----
{ const f = updateMan; updateMan = function (u, dt) {
  if ((CRT.on || u.crS) && u.alive && !u.remote && u.ai && !u.inVeh && (u.crT = (u.crT ?? rand(0, 1)) - dt) <= 0) {
    u.crT = 1; const A = u.ai, T = A.target, S = u.crS;
    if (S) { if (--S.t <= 0 || !CRT.L.includes(S.c)) { if (A.goal === S.at || A.mode === 'hold') { A.mode = S.mode; A.goal = S.goal; A.home = S.home; } u.crS = null; u.crT = rand(15, 30); } }
    else if ((A.mode === 'hold' || A.mode === 'advance') && !A.stand && !A.sap && !A.sh && A.home && T && T.alive && (A.alert > 0 || u.hitT < 6) && u.pos.distanceToSquared(T.pos) > 3800) {
      let b = null, bd = 18; for (const c of CRT.L) { if (c.R < 1.2 || c.R > 20) continue; const D = Math.hypot(c.x - u.pos.x, c.z - u.pos.z); if (D < bd && UNITS.reduce((n, o) => n + (o.alive && o.crS && o.crS.c === c ? 1 : 0), 0) < c.R / 1.5) { bd = D; b = c; } }
      if (b) { const dx = T.pos.x - b.x, dz = T.pos.z - b.z, D = Math.hypot(dx, dz) || 1, r = b.R * (b.d > 1.2 ? 0.55 : 0.2), k = b.R > 3 ? rand(-0.4, 0.4) * b.R : 0, at = V3(b.x + dx / D * r - dz / D * k, 0, b.z + dz / D * r + dx / D * k); u.crS = { c: b, at, mode: A.mode, goal: A.goal, home: A.home.clone(), t: bd / 3 + rand(10, 18) }; A.goal = at; A.mode = 'advance'; }
    }
  }
  return f(u, dt);
}; }

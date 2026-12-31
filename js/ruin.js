'use strict';
// ======================= WHAT A NUCLEAR BLAST LEAVES =======================
// Houses, walls, tents and towers come down when the shock wave reaches them: close in all of them, further off some. Everything built is merged into
// big meshes (flushBuildings), so their points are pressed down in place into heaps of clay with stumps of walls; the solid boxes (BLD) sink with them.
// The last bomb (doom.js) also leaves a crater nearly 300 m wide in the height grid itself. A new battle puts everything back.
const RUI = { R: 1000, full: 560, step: 125, M: [], L: [], keep: new Map(), box: [], fl: [], big: null, inst: [], fx: 0 };
{ const f = flushBuildings; flushBuildings = function () { const n = new Set(WORLD.group.children); f(); RUI.M = []; for (const o of WORLD.group.children) if (!n.has(o)) o.traverse(m => { if (m.isMesh && !m.isInstancedMesh) RUI.M.push(m); }); if (CT.on) RUI.M.push(...CT.G); }; }
const ruWet = (x, z) => AT.wl && riverD(x, z) < RIV.edge + 10 || waterAt(x, z) > groundH(x, z) - 0.2;   // bridges and piers stay
// what is left of the height at a place: 1 it stands, 0.03 a heap
function ruKeep(w, x, z, d) {
  if (d > w.full) { const p = (d - w.full) / (w.R - w.full), i = Math.floor(x / 13), j = Math.floor(z / 13); if (ghash(i * 3 + 5, j) < 0.15 + p * 0.85) return 1; }
  const n = clamp(noise2(x * 0.33 + 7, z * 0.33) * 0.5 + 0.5, 0, 1); return d > w.full ? 0.12 + 0.6 * n * n : 0.09 + 0.6 * n ** 2.4;
}
// st + end: a big mesh is done in pieces, a few milliseconds a frame; it goes to the card once, when all of it is ready. Returns true when done
function ruMesh(m, w, r0, r1, st = null, end = 0) {
  const g = m.geometry, P = g.attributes.position, A = P.array, C = g.attributes.color, X = w.at.x, Z = w.at.z, B = RUI.big; if (!g.boundingSphere) g.computeBoundingSphere();
  const s = g.boundingSphere, D = Math.hypot(s.center.x - X, s.center.z - Z); if (D - s.radius > r1 || D + s.radius < r0) return true; let hit = !!(st && st.hit); const a2 = r0 * r0, b2 = r1 * r1;
  for (let i = st ? st.i : 0; i < A.length; i += 3) {
    if (st && i % 3072 === 0 && i > st.i && performance.now() > end) { st.i = i; st.hit = hit; return false; }
    const x = A[i], z = A[i + 2], dx = x - X, dz = z - Z, d2 = dx * dx + dz * dz; if (d2 < a2 || d2 >= b2) continue; const y = A[i + 1], gy = groundH(x, z), h = y - gy;
    const hole = B && (x - B.x) ** 2 + (z - B.z) ** 2 < (B.R * 1.9) ** 2 || w.hole && d2 < w.hole * w.hole; if (!hole && h < 0.14 || ruWet(x, z)) continue;
    const k = hole ? 0 : ruKeep(w, x, z, Math.sqrt(d2)); if (k >= 1) continue;
    if (!hit) { hit = true; if (!RUI.keep.has(m)) RUI.keep.set(m, [A.slice(), C ? C.array.slice() : null]); }
    if (hole) { A[i + 1] = gy - 3; continue; }
    const j = Math.min(1, h / 2) * 1.1; A[i] = x + j * Math.sin(x * 2.1 + y * 1.7 + z); A[i + 1] = gy + h * k + 0.05 * Math.sin(x * 5 + z * 7); A[i + 2] = z + j * Math.sin(z * 2.3 - y * 1.3 + x);
    if (C) for (let q = 0; q < C.itemSize; q++) C.array[i / 3 * C.itemSize + q] *= 0.62;   // scorched
  }
  if (hit) { P.needsUpdate = true; if (C) C.needsUpdate = true; } return true;
}
function ruBoxes(w, r0, r1, show) {
  const own = new Set(); for (const D of DIG.list) for (const b of D.solids) own.add(b); const near = []; let any = false;
  for (const b of BLD) {
    if (b.kind === 'rock' || own.has(b)) continue; const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, d = Math.hypot(x - w.at.x, z - w.at.z); if (d < r0 || d >= r1 || ruWet(x, z)) continue;
    if (ruKeep(w, x, z, d) >= 1 && !(RUI.big && Math.hypot(x - RUI.big.x, z - RUI.big.z) < RUI.big.R * 1.9)) continue; const g = groundH(x, z); if (b.y1 < g + 0.5) continue;
    if (b.room || b.kind === 'tower' || b.kind === 'tent') for (const u of UNITS.slice()) if (u.alive && u.kind === 'man' && !u.inVeh && !u.remote && !u.mirror && u.pos.x > b.x0 - 0.3 && u.pos.x < b.x1 + 0.3 && u.pos.z > b.z0 - 0.3 && u.pos.z < b.z1 + 0.3 && u.pos.y > g - 1) { if (show) damage(u, u.isPlayer ? 65 : 90, 'blast', null); if (!u.isPlayer) { u.pos.y = heightAt(u.pos.x, u.pos.z); u.root.position.y = u.pos.y; } }   // the roof comes down on them
    RUI.box.push([b, b.y0, b.y1, b.room]); b.room = false; b.y1 = g + 0.2; b.y0 = Math.min(b.y0, b.y1 - 0.5); any = true; if (show && b.kind !== 'wall') near.push([Math.hypot(x - camera.position.x, z - camera.position.z), x, g, z, b]);
  }
  for (const T of NY.list.slice()) { const d = Math.hypot(T.x - w.at.x, T.z - w.at.z); if (d >= r0 && d < r1 && ruKeep(w, T.x, T.z, d) < 1) { scene.remove(T.g); scene.remove(T.d); NY.list.splice(NY.list.indexOf(T), 1); } }
  for (const F of FLAGS) if (F.mesh && F.mesh.visible) { const d = Math.hypot(F.x - w.at.x, F.z - w.at.z); if (d >= r0 && d < r1 && ruKeep(w, F.x, F.z, d) < 1) { F.mesh.visible = false; RUI.fl.push(F.mesh); } }
  if (show) {
    near.sort((a, b) => a[0] - b[0]); near.slice(0, 16).forEach(([d, x, g, z, b], i) => {   // it bursts apart: bricks, a cloud of clay dust, something burns
      if (d > 1600) return; const p = V3(x, g + 1.2, z), ax = (x - w.at.x), az = (z - w.at.z), L = Math.hypot(ax, az) || 1; debris(p, d < 500 ? 12 : 5, 13, 2.2);
      for (let k = 0; k < (d < 500 ? 12 : 6); k++) { const s = rand(4, 16); SMOKE.add(x + rand(-3, 3), g + rand(0.4, 3), z + rand(-3, 3), ax / L * s + rand(-3, 3), rand(1, 5), az / L * s + rand(-3, 3), rand(5, 11), 2.4, rand(9, 15), 0xb59a74, 0xc9b594, 0.62, 0, 0.9, 0); }
      if (i < 9 && b.kind !== 'tower' && ghash(Math.floor(x), Math.floor(z)) < 0.6) addFire(null, V3(x, g + 0.4, z), 1.8, rand(50, 110)); if (i < 2) SND.crack(p);
    });
  }
  return any;
}
// a nuclear blast at a point: the ruin runs out with its shock wave
function ruStart(at, R = RUI.R, full = RUI.full) { if (R > 0) RUI.L.push({ at: at.clone(), R, full, r: 0, done: 0, q: [] }); }
function ruTick(dt) {
  for (let i = RUI.L.length - 1; i >= 0; i--) {
    const w = RUI.L[i]; w.r = Math.max(w.r, 170); w.r += bwV(BW.nuke, w.r) * dt;
    if (!w.q.length && w.done < w.R && w.r >= w.done + RUI.step * 0.5) { const a = w.done, b = Math.min(w.R, a + RUI.step); w.done = b; if (ruBoxes(w, a, b, true)) w.q = RUI.M.map(m => [m, a, b, { i: 0, hit: false }]); }
    const t = performance.now(); while (w.q.length && performance.now() - t < 4) { const [m, a, b, st] = w.q[w.q.length - 1]; if (!ruMesh(m, w, a, b, st, t + 4)) break; w.q.pop(); }   // a few milliseconds a frame
    if (w.hole && w.done && !w.q.length && !w.cr) { w.cr = true; for (const R of [40, 26, 15]) if (crRoom(w.at.x, w.at.z, R)) { crAdd(w.at.x, w.at.z, R); break; } }   // the houses at ground zero are gone now: room for the crater
    if (w.done >= w.R && !w.q.length) RUI.L.splice(i, 1);
  }
}
{ const f = nkBoom; nkBoom = function (at, by, show) { f(at, by, show); if (!show) { ruStart(at); const w = RUI.L[RUI.L.length - 1]; if (w) w.hole = 44; } };
  const u = updateMission; updateMission = function (dt) { u(dt); if (RUI.L.length) ruTick(dt); }; }

// ---- the crater of the last bomb ----
const ruShape = (q, d) => q < 1 ? -d + d * 1.16 * q * q * (3 - 2 * q) : q < 1.9 ? d * 0.16 * (1 - (q - 1) / 0.9) ** 2 : 0;
function ruSpot(at, R) {   // the nearest place to ground zero with no river, road, runway or dugout in it
  const me = [...UNITS.filter(u => u.isPlayer || u.remote || u.player).map(u => u.pos)], half = WORLD.size / 2 - R * 2.5;
  for (let r = 0; r <= 3600; r += 90) for (let i = 0, n = r ? Math.ceil(r / 45) : 1; i < n; i++) {
    const a = i / n * 6.2832, x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r; if (Math.abs(x) > half || Math.abs(z) > half) continue;
    if (Math.abs(x - roadX(z)) < R * 1.35 || Math.abs(x - roadX(z + R)) < R * 1.1 || Math.abs(x - roadX(z - R)) < R * 1.1 || me.some(p => Math.hypot(p.x - x, p.z - z) < R * 1.5) || PIT.list.some(p => Math.hypot(p.cx - x, p.cz - z) < R * 1.95)) continue;
    if (Object.values(MAP.bases).some(b => Math.hypot(b.x - x, b.z - z) < R + 90) || aeroAt(x, z, R * 1.95) || normalAt(x, z, _v1).y < 0.93) continue;
    let wet = false; for (let k = 0; k < 16 && !wet; k++) for (const q of [0.5, 1, 1.5, 1.95]) if (ruWet(x + Math.cos(k * 0.3927) * R * q, z + Math.sin(k * 0.3927) * R * q)) { wet = true; break; }
    if (!wet) return [x, z];
  }
  return null;
}
function ruRedraw(B) { const e = B.R * 2.2 + TERR.CH * WORLD.cell / 2; for (const c of TERR.list) if (c.mesh && Math.abs(c.cx - B.x) < e && Math.abs(c.cz - B.z) < e) { const s = c.step; WORLD.group.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = chunkMesh(c, s); WORLD.group.add(c.mesh); } }
function ruCrater(x, z, R) {
  if (!TERR.on || RUI.big || !isFinite(x + z + R)) return false; const c = WORLD.cell, e = R * 1.9, d = R * 0.32, H = WORLD.size / 2, i0 = Math.max(0, Math.ceil((x - e + H) / c)), i1 = Math.min(HN - 1, Math.floor((x + e + H) / c)), j0 = Math.max(0, Math.ceil((z - e + H) / c)), j1 = Math.min(HN - 1, Math.floor((z + e + H) / c)), old = [];
  for (const q of woodNear(x, z, R * 1.2).slice()) treeFell(q, 0, true, true);   // out of the way of men and bullets
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * HN + i, q = Math.hypot(i * c - H - x, j * c - H - z) / R; old.push(k, HG[k]); if (q < 1.9) HG[k] += ruShape(q, d) + (q < 1.6 ? 1.3 * noise2(i * 0.9, j * 0.9) : 0); }
  const B = RUI.big = { x, z, R, d, old }; ruRedraw(B);
  // what grew there: gone from the hole, lifted with the ground on the ring
  const seen = new Set(), arr = (a, n, up) => { if (seen.has(a)) return; seen.add(a); let hit = false; for (let o = 0; o < n * 16; o += 16) { const q = Math.hypot(a[o + 12] - x, a[o + 14] - z) / R; if (q > 1.9) continue; RUI.inst.push([a, o + 13, a[o + 13], up]); a[o + 13] += q < 1.25 ? -400 : ruShape(q, d); hit = true; } if (hit && up) up.needsUpdate = true; };
  for (const L of NAT.near) arr(L.M, L.M.length / 16, null); for (const V of VEGM) for (const m of [V.hi, V.lo]) if (m && m.isInstancedMesh) arr(m.instanceMatrix.array, m.instanceMatrix.count, m.instanceMatrix); for (const L of NAT.near) for (const T of Object.values(L.far)) for (const m of T) if (m.isInstancedMesh) arr(m.instanceMatrix.array, m.instanceMatrix.count, m.instanceMatrix);
  NAT.rw = 0; GR.cells.clear(); for (const L of [GR.near, GR.far]) if (L) L.cx = 1e9; for (const u of UNITS) if (!isAir(u) && Math.hypot(u.pos.x - x, u.pos.z - z) < e) { u.pos.y = heightAt(u.pos.x, u.pos.z); u.root.position.y = u.pos.y; }
  return true;
}
{ const f = groundAttr; groundAttr = function (x, z, h, def, sp, ti, k) {   // fused black in the middle, bare brown earth thrown far out
  f(x, z, h, def, sp, ti, k); const B = RUI.big; if (!B || MAP !== def) return; const dx = x - B.x, dz = z - B.z, q = Math.hypot(dx, dz) / B.R; if (q > 3) return; const t = Math.atan2(dz, dx), e = 2 + 0.35 * Math.sin(5 * t) + 0.3 * Math.sin(11 * t + 2), w = 1 - smooth(e - 0.8, e + 0.5, q); if (w <= 0) return;
  const m = 1 - smooth(0.15, 1, q), b = 0.6 - 0.34 * m + 0.08 * noise2(x * 0.06, z * 0.06), j = k * 4; ti[j] = lerp(ti[j], b * 0.86, w); ti[j + 1] = lerp(ti[j + 1], b * 0.9, w); ti[j + 2] = lerp(ti[j + 2], b * 0.88, w); ti[j + 3] *= 1 - w; sp[k * 3] = lerp(sp[k * 3], 0.75, w); sp[k * 3 + 1] = lerp(sp[k * 3 + 1], 0.25, w); sp[k * 3 + 2] *= 1 - w;
}; const g = grCell; grCell = function (L, i, j) { const c = g(L, i, j), B = RUI.big; return c && B && (c.x - B.x) ** 2 + (c.z - B.z) ** 2 < (B.R * 2) ** 2 ? null : c; }; }

// ---- after the last bomb nothing stands for kilometres ----
function ruTrees(at, R) {   // the trees lie with their tops away from the blast
  for (const L of [...WOOD.m.values()]) for (const q of L.slice()) { const dx = q.x - at.x, dz = q.z - at.z, d = Math.hypot(dx, dz); if (d > R || d > R * 0.6 && ghash(Math.floor(q.x), Math.floor(q.z)) < (d / R - 0.6) * 2.5) continue; const n = FELL.length; treeFell(q, Math.atan2(dx, dz) + rand(-0.15, 0.15), true, true); if (FELL.length > n) FELL[n].ru = true; }
}
const RUI_END = [6500, 3800, 145];
function ruEnd(at, x, z, R) { const w = { at: V3(at.x, 0, at.z), R: RUI_END[0], full: RUI_END[1] }; if (R > 0) ruCrater(x, z, R); RUI.L.length = 0; for (const m of RUI.M) ruMesh(m, w, 0, w.R); ruBoxes(w, 0, w.R, false); ruTrees(w.at, 2600); }
{ const b = doomBlast; doomBlast = function (B) { RUI.at = B.real.clone(); return b(B); };
  const g = afGo; afGo = function () { const was = afOn(); g(); if (was || !afOn()) return; const at = RUI.at || camera.position.clone(), s = ruSpot(at, RUI_END[2]) || [0, 0], R = s[0] || s[1] ? RUI_END[2] : 0; ruEnd(at, s[0], s[1], R); RUI.end = [at.x, at.z, s[0], s[1], R]; if (netLive()) NET.ev.push(['ru', ...RUI.end]); };
  const n = netEvent; netEvent = function (e, c) { if (e[0] === 'ru') { if (!c && !RUI.end) { const v = e.slice(1).map(Number); if (v.length === 5 && v.every(isFinite) && v[4] < 400) { RUI.end = v; ruEnd({ x: v[0], z: v[1] }, v[2], v[3], v[4]); } } return; } if (e[0] === 'rn') { if (!c && isFinite(+e[1] + +e[2])) { const w = { at: V3(+e[1], 0, +e[2]), R: RUI.R, full: RUI.full }; for (const m of RUI.M) ruMesh(m, w, 0, w.R); ruBoxes(w, 0, w.R, false); } return; }
    if (e[0] === 'dq' && c) { for (const q of RUI.was || []) NET.direct.push([c, ['rn', ...q]]); if (RUI.end) NET.direct.push([c, ['ru', ...RUI.end]]); } return n(e, c); };
  const s = ruStart; ruStart = function (at, ...a) { (RUI.was = RUI.was || []).push([+at.x.toFixed(1), +at.z.toFixed(1)]); return s(at, ...a); }; }
function ruBack() {   // the map as it was
  for (const [m, [p, c]] of RUI.keep) { m.geometry.attributes.position.array.set(p); m.geometry.attributes.position.needsUpdate = true; if (c) { m.geometry.attributes.color.array.set(c); m.geometry.attributes.color.needsUpdate = true; } }
  for (let i = RUI.box.length - 1; i >= 0; i--) { const [b, y0, y1, r] = RUI.box[i]; b.y0 = y0; b.y1 = y1; b.room = r; } for (const f of RUI.fl) f.visible = true;
  for (let i = RUI.inst.length - 1; i >= 0; i--) { const [a, o, y, up] = RUI.inst[i]; a[o] = y; if (up) up.needsUpdate = true; }
  const B = RUI.big; RUI.big = null; if (B) { for (let i = 0; i < B.old.length; i += 2) HG[B.old[i]] = B.old[i + 1]; ruRedraw(B); NAT.rw = 0; GR.cells.clear(); }
  RUI.keep.clear(); RUI.box.length = RUI.fl.length = RUI.inst.length = RUI.L.length = 0; RUI.end = RUI.was = RUI.at = null;
}
{ const k = digClear; digClear = function () { ruBack(); k(); }; const m = buildMap; buildMap = function (...a) { ruBack(); return m(...a); }; }

'use strict';
// ======================= HOLES IN CLAY WALLS =======================
// A shell, a rocket, a bomb or a grenade right at the wall breaks a hole in a clay house one can walk, look and shoot through. The walls are merged
// into the big meshes of the village, so nothing is cut out of them: their shader leaves out what lies inside a hole (the ten nearest, BRC.u), and a
// torn clay edge with rubble is put there. The solid pieces of the wall (vlRoom) are split round the opening. blast() runs on every computer of
// a network game with the same numbers, so the hole is the same for all.
const BRC = { L: [], max: 40, n: 10, t: 0, u: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, mat: null };
const bwEdge = (a, s) => 1 + 0.1 * Math.sin(3 * a + s) + 0.06 * Math.sin(7 * a + 2.3 * s) + 0.035 * Math.sin(13 * a + s);
{ const c = VLM.mud.clone(), m = VLM.mud, obc = m.onBeforeCompile, key = m.customProgramCacheKey; c.onBeforeCompile = (sh, r) => obc.call(c, sh, r); c.customProgramCacheKey = () => key.call(c) + 'bw0'; c.side = THREE.DoubleSide; BRC.mat = c; }   // the edge itself must not be cut
function bwCut(m) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.onBeforeCompile = (sh, r) => {
    old.call(m, sh, r); sh.uniforms.bwH = BRC.u; sh.vertexShader = 'varying vec3 vBwP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvBwP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vBwP; uniform vec4 bwH[10];\n` + sh.fragmentShader.replace('void main() {', `void main() {
      for (int i = 0; i < 10; i++) { vec4 h = bwH[i]; if (h.w == 0.0) break; vec3 d = vBwP - h.xyz; float R = abs(h.w), n = h.w > 0.0 ? d.z : d.x, a = h.w > 0.0 ? d.x : d.z;
        if (abs(n) < 0.42 && d.y > 0.03 - 0.9 * R) { float r = length(vec2(a, d.y)); if (r < R * 1.2) { float t = atan(d.y, a), s = h.y * 3.0; if (r < R * (1.0 + 0.1 * sin(3.0 * t + s) + 0.06 * sin(7.0 * t + 2.3 * s) + 0.035 * sin(13.0 * t + s))) discard; } } }`);
  }; m.customProgramCacheKey = () => 'bw' + key; m.needsUpdate = true;
}
bwCut(VLM.mud); bwCut(VLM.plank);
// ---- the torn edge through the wall, and what fell out of it on both sides ----
function bwMesh(h) {
  const { R, c, al, tint, dir } = h, P = [], C = [], U = [], I = [], N = 72, rows = [[0.23, 1], [0.1, 0.93], [-0.06, 0.9], [-0.18, 0.95], [-0.245, 1]], s = c.y * 3, lo = 0.03 - 0.9 * R, put = (a, y, n) => al ? [c.x + n * dir, c.y + y, c.z + a] : [c.x + a, c.y + y, c.z + n * dir];
  rows.forEach(([n, k], j) => { for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, q = j % 4 ? k + 0.03 * Math.sin(t * 5 + j * 1.9) + 0.022 * Math.sin(t * 11 + j * 4) : 1, r = R * bwEdge(t, s) * q, y = Math.max(lo, Math.sin(t) * r); P.push(...put(Math.cos(t) * r, y, n)); const g = [1, 0.9, 0.78, 0.66, 0.6][j] * (0.92 + 0.1 * Math.sin(t * 9 + j)); C.push(tint[0] * g, tint[1] * g, tint[2] * g); U.push(t * R / 2.6, n / 2.6); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g0.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g0.setIndex(I); g0.computeVertexNormals(); const G = [g0.toNonIndexed()];
  for (let i = 0; i < 26; i++) {   // lumps of clay: most on the side away from the blast
    const out = i % 3 === 0 ? 1 : -1, n = out * (0.3 + Math.random() ** 2 * 1.5), a = rand(-1, 1) * R * 1.1, r = rand(0.05, i < 8 ? 0.2 : 0.11), q = new THREE.IcosahedronGeometry(r, 0), v = q.attributes.position; for (let j = 0; j < v.count; j++) { const e = 1 + 0.25 * Math.sin(v.getX(j) * 40 + v.getY(j) * 31 + i); v.setXYZ(j, v.getX(j) * e, v.getY(j) * e * 0.7, v.getZ(j) * e); }
    q.rotateY(rand(0, 6)); const p = put(a, 0, n * (h.in ? -1 : 1)), rel = n * (h.in ? -1 : 1), y = rel < -0.25 ? h.fl : Math.abs(rel) < 0.25 ? h.fl : heightAt(p[0], p[2]); q.translate(p[0], y + r * 0.35, p[2]); q.computeVertexNormals(); const col = []; for (let j = 0; j < v.count; j++) { const e = rand(0.7, 0.95); col.push(tint[0] * e, tint[1] * e, tint[2] * e); } q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.push(q.index ? q.toNonIndexed() : q);
  }
  const o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(G), BRC.mat); o.receiveShadow = true; o.castShadow = false; scene.add(o);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.3, R * 2.2), MAT.dark); { const p = put(0, 0, -0.26); d.position.set(p[0], Math.max(p[1], h.fl + R * 1.1), p[2]); d.rotation.y = al ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI; } d.visible = false; scene.add(d); return [o, d];   // from afar the rooms are not drawn: the dark stands for them
}
// ---- the solid wall round the opening ----
function bwSplit(h) {
  const { c, al, R } = h, W = 0.72 * R / 1.1, top = c.y + 0.76 * R, k0 = al ? 'z0' : 'x0', k1 = al ? 'z1' : 'x1', n0 = al ? 'x0' : 'z0', n1 = al ? 'x1' : 'z1', a = al ? c.z : c.x, n = al ? c.x : c.z, A0 = a - W, A1 = a + W;
  for (const b of [...new Set([...bldNear(c.x, c.z), ...bldNear(al ? c.x : A0, al ? A0 : c.z), ...bldNear(al ? c.x : A1, al ? A1 : c.z)])]) {
    if (b.room || b.kind !== 'house' || b[n1] - b[n0] > 0.6 || Math.abs((b[n0] + b[n1]) / 2 - n) > 0.15 || b[k1] <= A0 || b[k0] >= A1 || b.y1 <= h.fl || b.y0 >= top) continue; const i = BLD.indexOf(b); if (i < 0) continue;
    const add = [], piece = o => { const q = Object.assign({}, b, o); if (q[k1] - q[k0] > 0.02 && q.y1 - q.y0 > 0.02) add.push(q); }; if (b[k0] < A0) piece({ [k1]: A0 }); if (b[k1] > A1) piece({ [k0]: A1 }); const m = { [k0]: Math.max(b[k0], A0), [k1]: Math.min(b[k1], A1) }; if (b.y0 < h.fl) piece({ ...m, y1: h.fl }); if (b.y1 > top) piece({ ...m, y0: top });
    BLD.splice(i, 1, ...add); h.cut.push([b, add]);
  }
  hashBuildings();
}
// one blast, one wall of one house: the nearest that it reaches
function bwBlast(p, size, radius, kind) {
  if (radius < 4 || BRC.L.length >= BRC.max || kind === 'fire') return; const reach = radius >= 20 ? 5 : radius >= 10 ? 2.2 : radius >= 5.5 && size >= 1.5 || radius <= 6 && size >= 1.8 ? 1.1 : 0.75; let best = null, bd = reach; const seen = new Set();
  for (const gx of [-1, 0, 1]) for (const gz of [-1, 0, 1]) for (const b of bldNear(p.x + gx * reach, p.z + gz * reach)) {
    if (!b.cl || !b.room || seen.has(b)) continue; seen.add(b); const K = b.cl; if (p.y < K.y - 0.5 || p.y > K.ch + 0.6) continue;
    for (const al of [0, 1]) for (const dir of [-1, 1]) {
      const face = al ? dir > 0 ? b.x1 : b.x0 : dir > 0 ? b.z1 : b.z0, n = ((al ? p.x : p.z) - face) * dir, d = n > 0 ? n : Math.max(0, -n - VL_TH), a = al ? p.z : p.x, e0 = (al ? b.z0 : b.x0) + VL_TH + 0.95, e1 = (al ? b.z1 : b.x1) - VL_TH - 0.95; if (e1 <= e0 || a < e0 - 1.2 || a > e1 + 1.2 || d >= bd) continue;
      // beside the doors and windows, not over them: the nearest free piece of the wall
      const op = K.op.filter(o => o.al === al && o.dir === dir), fit = v => v >= e0 && v <= e1 && op.every(o => Math.abs(v - o.a) >= o.hw + 1.12), at0 = clamp(a, e0, e1), L = [at0]; for (let i = 1; i < 12; i++) L.push(at0 + i * 0.15, at0 - i * 0.15);
      const free = v => [0.75, 1.1].every(q => [-0.45, 0, 0.45].every(e => { const x = al ? face - dir * q : v + e, z = al ? v + e : face - dir * q; return !bldNear(x, z).some(o => !o.room && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && o.y1 > K.fl + 0.25 && o.y0 < K.fl + 1.6); })), F = L.filter(fit), at = F.find(free) ?? F[0]; if (at === undefined || Math.abs(at - a) > 1.7) continue;
      bd = d; best = { b, al, dir, a: at, face, in: n < -VL_TH / 2 };
    }
  }
  if (best) bwMake(best, radius >= 20 ? 1.3 : 1.1);
}
function bwMake({ b, al, dir, a, face, in: inn }, R) {
  const K = b.cl; R = Math.min(R, (K.ch - K.fl - 0.25) / 1.95); if (R < 0.9) return null; const n = face - dir * VL_TH / 2, c = al ? V3(n, K.fl + 0.9 * R, a) : V3(a, K.fl + 0.9 * R, n); if (BRC.L.some(h => h.b === b && h.c.distanceTo(c) < 0.9)) return null;
  const h = { b, al, dir, R, c, fl: K.fl, tint: K.tint, in: inn, cut: [], on: null }; bwSplit(h); h.m = bwMesh(h); BRC.L.push(h); BRC.t = 0;
  for (let i = 0; i < 22; i++) { const s = (inn ? 1 : -1) * dir, v = rand(1, 5) * (i % 3 ? s : -s); SMOKE.add(c.x + rand(-0.5, 0.5), c.y + rand(-0.8, 0.8), c.z + rand(-0.5, 0.5), al ? v : rand(-1, 1), rand(0, 1.6), al ? rand(-1, 1) : v, rand(1.5, 3.6), 0.5, rand(2, 4.5), 0xb59c78, 0xcdb995, 0.5, 0, 1.4, 0.1); }
  const s = AU.ctx && spot(c, 1.6, 120); if (s) { burst(s.n, s.t + 0.05, 'lowpass', 260, 0.9, 0.9, 1.6, 0.01); burst(s.n, s.t + 0.25, 'bandpass', 700, 0.8, 0.8, 0.5, 0.05); } return h;
}
{ const f = blast; blast = function (p, size, radius, dmg, from, kind, ...a) { const x = p.x, y = p.y, z = p.z, r = f(p, size, radius, dmg, from, kind, ...a); if (WORLD.group && VL.live.length) bwBlast(V3(x, y, z), size, radius, kind); return r; }; }
function bwTick() {   // the nearest ten to the shader; the dark where the room behind is not drawn
  const c = camera.position; for (const h of BRC.L) { h.d = h.c.distanceTo(c); const live = !!h.b.room, T = VL.live.find(t => Math.abs(t.x - h.b.cl.x) <= VL_SQ / 2 && Math.abs(t.z - h.b.cl.z) <= VL_SQ / 2); h.m[0].visible = live && h.d < 260; h.m[1].visible = live && !!T && !T.on; }
  const L = BRC.L.filter(h => h.b.room).sort((p, q) => p.d - q.d); for (let i = 0; i < BRC.n; i++) { const h = L[i], v = BRC.u.value[i]; if (h) v.set(h.c.x, h.c.y, h.c.z, h.al ? -h.R : h.R); else v.set(0, 0, 0, 0); }
}
{ let n = 0; const f = renderFrame; renderFrame = function (dt) { if (BRC.L.length && (BRC.t === 0 || n++ % 10 === 0)) { BRC.t = 1; bwTick(); } return f(dt); }; }
function bwClear() {
  if (!BRC.L.length) return; for (const h of BRC.L.reverse()) { for (const [b, add] of h.cut.reverse()) { let at = -1; for (const q of add) { const i = BLD.indexOf(q); if (i >= 0) { BLD.splice(i, 1); at = i; } } if (at >= 0 || !add.length) BLD.push(b); } for (const o of h.m) { scene.remove(o); o.geometry.dispose(); } }
  BRC.L = []; for (const v of BRC.u.value) v.set(0, 0, 0, 0); hashBuildings();
}
{ const f = clearWorld; clearWorld = function () { f(); bwClear(); }; }

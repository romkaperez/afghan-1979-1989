'use strict';
// ======================= THE KISHLAK: LIFELIKE CLAY HOUSES =======================
// house() and duval() of terrain.js drawn again: walls of hand-laid clay with round corners, a lean and a soft swell, doors
// and windows set deep into them, a parapet round the roof, poplar beams, awnings, gates, ladders and firewood. The solid
// boxes that stop people and bullets are the same as before, and srand() is not touched, so every map keeps its layout.
const VLM = {
  mud: new THREE.MeshStandardMaterial({ map: tex('clay_plaster'), normalMap: tex('clay_plaster_n', 1, false), normalScale: new THREE.Vector2(1.3, 1.3), vertexColors: true, roughness: 0.97 }),
  stone: new THREE.MeshStandardMaterial({ map: tex('masonry'), normalMap: tex('masonry_n', 1, false), vertexColors: true, roughness: 0.95 }),
  plank: new THREE.MeshStandardMaterial({ map: tex('planks'), normalMap: tex('planks_n', 1, false), vertexColors: true, roughness: 0.86 }),
  straw: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#7d6740'; c.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const x = Math.random() * W, y = Math.random() * H, a = (Math.random() - 0.5) * 0.7, l = 14 + Math.random() * 40, k = 0.55 + Math.random() * 0.75; c.strokeStyle = `rgb(${168 * k | 0},${140 * k | 0},${88 * k | 0})`; c.lineWidth = 0.8 + Math.random() * 1.4; for (const o of [-H, 0, H]) for (const q of [-W, 0, W]) if (y + o > -60 && y + o < H + 60 && x + q > -60 && x + q < W + 60) { c.beginPath(); c.moveTo(x + q, y + o); c.lineTo(x + q + Math.sin(a) * l, y + o + Math.cos(a) * l); c.stroke(); } } }) }),
  jute: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: canvasTex(128, 128, (c, W, H) => { c.fillStyle = '#a08a62'; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const k = ((x + y) / 2 % 2 ? 0.8 : 1.12) * (0.88 + Math.random() * 0.22); c.fillStyle = `rgb(${160 * k | 0},${138 * k | 0},${98 * k | 0})`; c.fillRect(x, y, 2, 2); } }, 2) }),
  // an Afghan rug: borders, a red field with rows of octagons
  rug: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: canvasTex(256, 384, (c, W, H) => {
    c.fillStyle = '#2a1716'; c.fillRect(0, 0, W, H); const B = [['#7c1d1c', 8], ['#d8c39a', 14], ['#23202c', 18], ['#8a2320', 36], ['#d0b98c', 40], ['#6f1717', 43]]; for (const [k, i] of B) { c.fillStyle = k; c.fillRect(i, i, W - i * 2, H - i * 2); }
    const dia = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.fill(); }; for (let x = 27; x < W - 20; x += 13.5) for (const y of [27, H - 27]) { dia(x, y, 6, '#d8c39a'); dia(x, y, 3, '#23202c'); } for (let y = 27; y < H - 20; y += 13.75) for (const x of [27, W - 27]) { dia(x, y, 6, '#d8c39a'); dia(x, y, 3, '#23202c'); }
    const oct = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85); } c.fill(); }; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const x = 74 + i * 54, y = 78 + j * 57; oct(x, y, 25, '#1f1a26'); oct(x, y, 22, '#a5372c'); oct(x, y, 15, '#d8c39a'); oct(x, y, 12, '#1f2b3e'); dia(x, y, 7, '#a5372c'); if (i < 2 && j < 4) dia(x + 27, y + 28, 7, '#d8c39a'); }
    for (let y = 0; y < H; y += 2) { c.fillStyle = y % 4 ? 'rgba(0,0,0,.13)' : 'rgba(255,240,210,.05)'; c.fillRect(0, y, W, 1); } for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(150,125,90,${Math.random() * 0.1})`; c.beginPath(); c.arc(Math.random() * W, Math.random() * H, 4 + Math.random() * 16, 0, 7); c.fill(); }
  }) }),
};
const VL = { last: [], tiles: new Map(), live: [], tile: null, hs: [], ws: [], s: 1, fr: null };
const vlR = () => (VL.s = (VL.s * 16807) % 2147483647) / 2147483647, vlA = (a, b) => a + (b - a) * vlR();
const vlSeed = (x, z) => { VL.s = 1 + Math.abs(Math.floor(x * 73.1 + z * 917.7)) % 2147483000; vlR(); vlR(); };
const vlN = (a, b, c) => (Math.sin(a * 1.31 + b * 0.7 + 1.7 * Math.sin(c * 0.9 + a * 0.4)) + Math.sin(b * 1.9 - c * 1.27 + 1.3 * Math.sin(a * 0.8 - b)) + 0.5 * Math.sin(a * 3.7 + c * 3.1 + b * 2.9)) / 2.5;   // -1..1, smooth
const vlM4 = new THREE.Matrix4(), vlQ = new THREE.Quaternion(), vlE = new THREE.Euler();
// The rooms are drawn only near the camera, by squares of 60 m; from afar an opening shows a dark pane instead
const VL_SQ = 60;
function vlTile(F, set, mat, g) { const k = Math.floor(F.x / VL_SQ) + ',' + Math.floor(F.z / VL_SQ); let T = VL.tiles.get(k); if (!T) VL.tiles.set(k, T = { x: (Math.floor(F.x / VL_SQ) + 0.5) * VL_SQ, z: (Math.floor(F.z / VL_SQ) + 0.5) * VL_SQ, near: new Map(), far: new Map(), N: null, on: null }); if (!T[set].has(mat)) T[set].set(mat, []); T[set].get(mat).push(g.index ? g.toNonIndexed() : g); }
const VL_IN = new Map(), vlIn = m => {   // the same material under a roof: no snow on it
  if (!VL_IN.has(m)) { const c = m.clone(); c.onBeforeCompile = (sh, r) => { m.onBeforeCompile.call(c, sh, r); sh.uniforms.natSn = { value: 0 }; }; c.customProgramCacheKey = () => m.customProgramCacheKey.call(m); VL_IN.set(m, c); } return VL_IN.get(m);
};
function vlTiles() {
  VL.live = []; for (const T of VL.tiles.values()) { const mk = (m, sh) => { const G = new THREE.Group(); for (const [mat, gs] of m) { const o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(gs), sh ? vlIn(mat) : mat); o.receiveShadow = true; o.castShadow = false; G.add(o); } WORLD.group.add(G); return G; }; VL.live.push({ x: T.x, z: T.z, N: mk(T.near, true), F: mk(T.far), on: null }); }
  VL.tiles.clear(); vlSee(true);
}
function vlSee(all) {
  const z = Math.tan(camera.fov * Math.PI / 360) / 0.7, c = camera.position; for (const T of VL.live) { const d = Math.hypot(Math.max(0, Math.abs(c.x - T.x) - VL_SQ / 2 - 6), Math.max(0, Math.abs(c.z - T.z) - VL_SQ / 2 - 6), Math.max(0, c.y - heightAt(T.x, T.z) - 5)) * z, on = d < (T.on ? 62 : 55); if (on !== T.on || all) { T.on = on; T.N.visible = on; T.F.visible = !on; } }
}
{ const f = lodStep; let n = 0; lodStep = function () { f(); if (VL.live.length && n++ % 6 === 0) vlSee(); }; }
// a geometry with one tint, placed in the frame F = { x, y, z, ry }
function vlPut(mat, g, c, F) {
  if (!g.attributes.color) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  if (F.ry) g.rotateY(F.ry); g.translate(F.x, F.y, F.z); VL.tile ? vlTile(VL.tile, 'near', mat, g) : addGeo(mat, g);
}
const vlBox = (F, mat, c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, tile = 1) => { const g = boxM(w, h, d, 0, 0, 0, 0, tile); if (h > w && mat === VLM.plank) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + x, u.getY(i)); } if (rx || ry || rz) g.applyMatrix4(vlM4.makeRotationFromEuler(vlE.set(rx, ry, rz))); g.translate(x, y, z); vlPut(mat, g, c, F); };
const vlLog = (F, c, r, len, x, y, z, ax, tilt = 0) => { const g = new THREE.CylinderGeometry(r * 0.88, r, len, 7); if (ax === 'x') g.rotateZ(Math.PI / 2 + tilt); else if (ax === 'z') g.rotateX(Math.PI / 2 + tilt); else if (tilt) g.rotateX(tilt); g.translate(x, y, z); vlPut(VLM.plank, g, c, F); };
const VL_WOOD = [[3.2, 2.7, 2.1], [2.5, 2.1, 1.7], [3.9, 3.5, 2.9]], VL_PAINT = [[1.4, 3.4, 4.6], [1.6, 3.6, 2.4], [3.4, 2.7, 2.0], [2.2, 2.9, 3.0], [3.4, 1.6, 1.1]];
// the skin of a house: a ring of columns round the plan, rows up the wall, then over the parapet and across the roof
function vlShell(F, w, d, H, open, tint) {
  const R = 0.2, hw = w / 2, hd = d / 2, cols = [], rows = [], seed = F.x * 0.37 + F.z * 0.53;
  const side = (k, len) => {   // straight parts: k 0 front +z, 1 right +x, 2 back, 3 left; u runs to the right when seen from outside
    const us = new Set(), a = -len / 2 + R, b = len / 2 - R, n = Math.max(1, Math.round((b - a) / 1.15)); for (let i = 0; i <= n; i++) us.add(+(a + (b - a) * i / n).toFixed(3));
    const ops = open.filter(o => o.k === k); for (const o of ops) { for (const u of [...us]) if (u > o.u0 - 0.25 && u < o.u1 + 0.25 && u !== +a.toFixed(3) && u !== +b.toFixed(3)) us.delete(u); us.add(o.u0); us.add(o.u1); }
    return [...us].sort((p, q) => p - q);
  };
  for (let k = 0; k < 4; k++) {
    const len = k % 2 ? d : w, off = k % 2 ? hw : hd, c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2);
    for (const u of side(k, len)) cols.push({ x: u * c + off * s, z: -u * s + off * c, nx: s, nz: c, k, u });
    for (const t of [0.33, 0.67]) { const q = k * Math.PI / 2 + t * Math.PI / 2, cu = len / 2 - R, co = off - R; cols.push({ x: cu * c + co * s + Math.sin(q) * R, z: -cu * s + co * c + Math.cos(q) * R, nx: Math.sin(q), nz: Math.cos(q), k: -1, u: 0 }); }
  }
  { const v = new Set([0, 0.35, H]); const n = Math.round(H / 1.0); for (let i = 1; i < n; i++) v.add(+(H * i / n).toFixed(3)); for (const o of open) { for (const y of [...v]) if (y > 0.35 && y < H && (Math.abs(y - o.v0) < 0.22 || Math.abs(y - o.v1) < 0.22)) v.delete(y); v.add(o.v0); v.add(o.v1); } for (const y of [...v].sort((a, b) => a - b)) rows.push([y, 0]); }
  rows.push([H + 0.16, -0.035], [H + 0.27, 0.02], [H + 0.3, 0.13], [H + 0.25, 0.25], [H + 0.1, 0.32]);
  const nW = rows.length, nc = cols.length, P = [], U = [], C = [], I = []; let run = 0; const uc = cols.map((c, i) => { if (i) run += Math.hypot(c.x - cols[i - 1].x, c.z - cols[i - 1].z); return run; }), total = run + Math.hypot(cols[0].x - cols[nc - 1].x, cols[0].z - cols[nc - 1].z), T = Math.max(1, Math.round(total / 2.6));
  const pos = (c, v, ins) => { const e = c.k >= 0 && open.some(o => o.k === c.k && c.u >= o.u0 - 0.01 && c.u <= o.u1 + 0.01) ? 0.3 : 1, q = -(v * 0.022 + ins) + (0.045 * vlN(c.x * 0.9 + seed, v * 1.1, c.z * 0.9) + 0.02 * vlN(c.x * 2.3, v * 2.7 + seed, c.z * 2.3)) * e - 0.03; return [c.x + c.nx * q, v + (v >= H ? 0.05 * vlN(c.x * 0.7, seed, c.z * 0.7) : 0), c.z + c.nz * q]; };
  const shade = (c, v, ins) => { let g = lerp(0.6, 1, smooth(0.35, 1.25, v + 0.25 * vlN(c.x * 1.7, seed, c.z * 1.7))) * (1 + 0.13 * vlN(c.x * 0.6 + 4, v * 0.8, c.z * 0.6 + seed)); if (v > H - 0.7 && v <= H) g *= 0.9 + 0.1 * vlN(c.x * 4, 0, c.z * 4); if (v > H + 0.2) g *= 1.1; if (ins > 0.3) g *= 0.72; return g; };
  for (let r = 0; r < nW; r++) for (let i = 0; i <= nc; i++) { const c = cols[i % nc], [v, ins] = rows[r], p = pos(c, v, ins), g = shade(c, v, ins); P.push(...p); U.push((i === nc ? total : uc[i]) / total * T, (v + ins) / 2.6 + seed); C.push(tint[0] * g, tint[1] * g, tint[2] * g); }
  for (let r = 0; r < nW - 1; r++) for (let i = 0; i < nc; i++) {
    const c = cols[i], c2 = cols[(i + 1) % nc], vm = (rows[r][0] + rows[r + 1][0]) / 2; if (c.k >= 0 && c.k === c2.k && open.some(o => o.k === c.k && (c.u + c2.u) / 2 > o.u0 && (c.u + c2.u) / 2 < o.u1 && vm > o.v0 && vm < o.v1)) continue;
    const a = r * (nc + 1) + i, b = a + 1, e = a + nc + 1, f = e + 1; I.push(a, b, f, a, f, e);
  }
  // the flat roof, sagging a little to the middle
  { const o = P.length / 3; P.push(0, H + 0.02, 0); U.push(0, 0); C.push(...tint.map(q => q * 0.98)); for (let i = 0; i <= nc; i++) { const j = ((nW - 1) * (nc + 1) + i) * 3; P.push(P[j], P[j + 1], P[j + 2]); U.push(P[j] / 2.6, P[j + 2] / 2.6); C.push(...tint.map(q => q * 0.8)); } for (let i = 0; i < nc; i++) I.push(o, o + 1 + i, o + 2 + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  { const n = g.attributes.normal; for (let r = 0; r < nW; r++) { const a = r * (nc + 1), b = a + nc; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  vlPut(VLM.mud, g, tint, F);
}
// a hole in the wall: its clay cheeks, the dark behind it, a door or a window with its lintel
function vlOpening(F, o, off, tint) {
  const A = o.k * Math.PI / 2, G = { x: F.x + Math.sin(F.ry + A) * off, y: F.y, z: F.z + Math.cos(F.ry + A) * off, ry: F.ry + A }, w = o.u1 - o.u0, h = o.v1 - o.v0, u = (o.u0 + o.u1) / 2, v = (o.v0 + o.v1) / 2, zf = -0.02, D = o.thru ? off + zf - (o.half - VL_TH) : 0.42, wd = VL_WOOD[Math.floor(vlR() * 3)], pt = o.paint;
  const P = [], C = [], U = [], q = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { P.push(...p); const s = lerp(1.0, 0.34, clamp((zf - p[2]) / D, 0, 1)); C.push(tint[0] * s, tint[1] * s, tint[2] * s); U.push((p[0] + p[2]) / 2.6, (p[1] + p[2]) / 2.6); } }, [x0, x1, y0, y1] = [o.u0, o.u1, o.v0, o.v1], b = zf - D, bv = 0.0;
  q([x0, y0, zf], [x0, y0, b], [x0 + bv, y1, b], [x0, y1, zf]); q([x1, y0, b], [x1, y0, zf], [x1, y1, zf], [x1, y1, b]); q([x0, y0, zf], [x1, y0, zf], [x1, y0, b], [x0, y0, b]); q([x0, y1, b], [x1, y1, b], [x1, y1, zf], [x0, y1, zf]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); vlPut(VLM.mud, g, tint, G);
  { const k = new THREE.PlaneGeometry(w, h); k.translate(u, v, b + 0.004); k.rotateY(G.ry); k.translate(G.x, G.y, G.z); o.thru ? vlTile(F, 'far', MAT.dark, k) : addGeo(MAT.dark, k); }
  for (const s of [-1, 1]) vlLog(G, wd, 0.055, w + 0.55, u, y1 + 0.05, zf - 0.035 + s * 0.035 - 0.02, 'x');   // the lintel of two poles
  if (o.door) {
    const z = zf - 0.2, a = vlR() < 0.35 ? o.thru ? 1.6 : vlA(0.5, 1.2) : o.thru ? 1.75 : 0; for (const s of [-1, 1]) vlBox(G, VLM.plank, wd, 0.09, h, 0.1, u + s * (w / 2 - 0.045), v, z); vlBox(G, VLM.plank, wd, w, 0.09, 0.1, u, y1 - 0.045, z); vlBox(G, VLM.plank, wd, w, 0.07, 0.16, u, y0 + 0.035, z);
    const n = w > 1.3 ? 2 : 1, lw = (w - 0.2) / n; for (let i = 0; i < n; i++) { const s = n === 1 ? 1 : i ? 1 : -1, hx = u + s * (w / 2 - 0.1), an = a * s * (n === 1 || i || o.thru ? 1 : 0.3), H = { x: G.x + Math.cos(G.ry) * hx + Math.sin(G.ry) * z, y: G.y, z: G.z - Math.sin(G.ry) * hx + Math.cos(G.ry) * z, ry: G.ry - an }; vlBox(H, VLM.plank, pt, lw, h - 0.16, 0.05, -s * lw / 2, v - 0.01, 0); for (const y of [0.25, 0.78]) vlBox(H, VLM.plank, wd, lw - 0.06, 0.1, 0.035, -s * lw / 2, y0 + h * y, 0.04); const r = new THREE.TorusGeometry(0.05, 0.009, 5, 12); r.translate(-s * (lw - 0.12), v, 0.05); vlPut(VLM.plank, r, [0.8, 0.8, 0.8], H); }
    vlBox(G, VLM.stone, [1.05, 0.98, 0.88], w + 0.5, 0.7, 0.5, u, y0 - 0.31, zf + 0.2, 0, 0, 0, 1.8); if (o.rise > 0.3) vlBox(G, VLM.stone, [1.05, 0.98, 0.88], w + 0.8, 0.7, 0.45, u, y0 - 0.31 - o.rise * 0.45, zf + 0.6, 0, 0, 0, 1.8);   // the steps
  } else {
    const z = zf - 0.17; for (const s of [-1, 1]) { vlBox(G, VLM.plank, wd, 0.06, h, 0.08, u + s * (w / 2 - 0.03), v, z); vlBox(G, VLM.plank, wd, w, 0.06, 0.08, u, v + s * (h / 2 - 0.03), z); } o.pass = o.thru && w > 0.74 && h > 0.84; if (!o.pass) { vlBox(G, VLM.plank, wd, 0.04, h, 0.05, u, v, z); vlBox(G, VLM.plank, wd, w, 0.035, 0.05, u, v + h * 0.12, z); } vlBox(G, VLM.plank, wd, w + 0.2, 0.05, 0.2, u, y0 - 0.02, zf + 0.0);
    if (o.shut) for (const s of [-1, 1]) if (vlR() < 0.9) { const sw = w / 2 - 0.02, c = vlR() < 0.25 && !o.pass, an = c ? 0.05 : vlA(2.5, 3.0), H = { x: G.x + Math.cos(G.ry) * (u + s * w / 2) + Math.sin(G.ry) * 0.03, y: G.y, z: G.z - Math.sin(G.ry) * (u + s * w / 2) + Math.cos(G.ry) * 0.03, ry: G.ry + s * an }; vlBox(H, VLM.plank, pt, sw, h, 0.035, -s * sw / 2, v, 0); for (const y of [-0.3, 0.3]) for (const t of [-1, 1]) vlBox(H, VLM.plank, pt.map(e => e * 0.8), sw - 0.05, 0.06, 0.02, -s * sw / 2, v + h * y, t * 0.026); }
  }
}
const VL_TH = 0.5;   // from the outer line of a wall to the face of the room
// the floor under a man in a room, rising with him over the doorstep
function vlFloor(x, z, y) {
  for (const b of bldNear(x, z)) if (b.room && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { const k = Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z) / 0.42; return Math.max(y, lerp(y, b.fl, Math.min(1, k))); }
  return y;
}
const vlSoft = (F, mat, c, w, h, d, x, y, z, ry = 0) => { const g = new THREE.SphereGeometry(1, 10, 7), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** 0.5; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * w / 2, f(p.getY(i)) * h / 2, f(p.getZ(i)) * d / 2); g.computeVertexNormals(); if (ry) g.rotateY(ry); g.translate(x, y, z); vlPut(mat, g, c, F); };
const vlTurn = (F, mat, c, pts, x, y, z, seg = 12) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg); g.translate(x, y, z); vlPut(mat, g, c, F); };
// a flat piece of wall, floor or ceiling in small squares, darker towards the corners of the room
function vlPlane(F, mat, a, b, n, w, h, col, tile = 2.6) {   // a the corner, b(u, v) the point, n the normal
  const nu = Math.max(1, Math.round(w / 0.7)), nv = Math.max(1, Math.round(h / 0.7)), P = [], N = [], U = [], C = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = w * i / nu, v = h * j / nv, p = b(a[0] + u, a[1] + v); P.push(...p); N.push(...n); U.push((a[0] + u) / tile, (a[1] + v) / tile); C.push(...col(p)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, r = q + nu + 1; I.push(q, q + 1, r + 1, q, r + 1, r); }
  const A = V3(P[0], P[1], P[2]), X = V3(P[3], P[4], P[5]).sub(A), Y = V3(P[(nu + 1) * 3], P[(nu + 1) * 3 + 1], P[(nu + 1) * 3 + 2]).sub(A); if (X.cross(Y).dot(V3(...n)) < 0) I.reverse();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); vlPut(mat, g, null, F);
}
// the room: walls round the openings, solid pieces for people and bullets, the floor, the ceiling, the things in it
function vlRoom(F, w, d, h, H, O, tint, fl, CH, big) {
  const iw = w / 2 - VL_TH, id = d / 2 - VL_TH, c = Math.round(Math.cos(F.ry)), s = Math.round(Math.sin(F.ry)), paint = [[0.62, 0.95, 0.9], [0.7, 0.92, 0.7], [0.72, 0.86, 1.02], [1, 0.98, 0.92]][Math.floor(vlR() * 4)], band = fl + 0.95;
  const box = (x0, x1, y0, y1, z0, z1) => { const a = F.x + x0 * c + z0 * s, b = F.x + x1 * c + z1 * s, e = F.z - x0 * s + z0 * c, f = F.z - x1 * s + z1 * c; return solid(Math.min(a, b), Math.max(a, b), Math.min(e, f), Math.max(e, f), F.y + y0, F.y + y1, 'house'); };
  const px = !big && w >= 7 ? w * 0.065 : null, ao = p => { let e = Math.min(p[1] - fl, CH - p[1]); const q = [iw - Math.abs(p[0]), id - Math.abs(p[2])]; let g = 0.5 + 0.5 * smooth(0, 0.8, e); for (const t of q) if (t > 0.01) g *= 0.62 + 0.38 * smooth(0, 0.8, t); return g * 0.66; };
  const wallC = low => p => { const g = ao(p), k = low && !big ? paint : [1.06, 1.03, 0.98]; return [tint[0] * k[0] * g, tint[1] * k[1] * g, tint[2] * k[2] * g]; };
  for (let k = 0; k < 4; k++) {
    const L = k % 2 ? d : w, off = k % 2 ? w / 2 : d / 2, Li = L / 2 - VL_TH, C = Math.round(Math.cos(k * Math.PI / 2)), S = Math.round(Math.sin(k * Math.PI / 2)), ops = O.filter(o => o.k === k && o.thru), us = [...new Set([-L / 2, L / 2, ...ops.flatMap(o => [o.u0, o.u1])])].sort((a, b) => a - b);
    const at = (u, z) => [u * C + z * S, -u * S + z * C], put = (u0, u1, v0, v1) => {
      if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return; const [x0, z0] = at(u0, off - VL_TH + 0.04), [x1, z1] = at(u1, off - 0.05); box(Math.min(x0, x1), Math.max(x0, x1), v0, v1, Math.min(z0, z1), Math.max(z0, z1));
      const a = Math.max(u0, -Li), b = Math.min(u1, Li), y0 = Math.max(v0, fl); if (b - a < 0.02) return; for (const [p, q] of y0 < band && v1 > band ? [[y0, band], [band, v1]] : [[y0, v1]]) if (q - p > 0.01) vlPlane(F, VLM.mud, [a - 0.004, p - (p > fl ? 0.004 : 0)], (u, v) => { const t = at(u, off - VL_TH); return [t[0], v, t[1]]; }, [-S, 0, -C], b - a + 0.008, q - p + (p > fl ? 0.008 : 0.004), wallC((p + q) / 2 < band)); };
    for (let i = 0; i < us.length - 1; i++) { const m = (us[i] + us[i + 1]) / 2, hs = ops.filter(o => m > o.u0 && m < o.u1).sort((a, b) => a.v0 - b.v0); let v = 0; for (const o of hs) { put(us[i], us[i + 1], v, o.v0); v = o.v1; } put(us[i], us[i + 1], v, CH); }
  }
  box(-w / 2, w / 2, CH, h + 0.7, -d / 2, d / 2);
  vlPlane(F, VLM.mud, [-iw, -id], (u, v) => [u, fl, v], [0, 1, 0], iw * 2, id * 2, p => { const g = ao([p[0], fl + 1, p[2]]) * 1.05; return [tint[0] * g, tint[1] * g * 0.97, tint[2] * g * 0.92]; });
  vlPlane(F, VLM.straw, [-iw, -id], (u, v) => [u, CH - 0.01, v], [0, -1, 0], iw * 2, id * 2, p => { const g = ao([p[0], fl + 1, p[2]]) * 0.62; return [1.3 * g, 1.0 * g, 0.85 * g]; }, 1.1);   // reed mats on the beams
  const wd = VL_WOOD[Math.floor(vlR() * 3)].map(q => q * 0.6), nb = Math.round(iw * 2 / 0.8); for (let i = 0; i < nb; i++) vlLog(F, wd.map(q => q * vlA(0.8, 1.1)), vlA(0.065, 0.085), id * 2, -iw + 0.35 + i * (iw * 2 - 0.7) / (nb - 1), CH - 0.09, 0, 'z');
  const dim = (q, k = 0.62) => q.map(e => e * k), rug = (rw, rd, x, z, ry = 0) => { const g = new THREE.PlaneGeometry(rw, rd, 4, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.018 + 0.008 * Math.abs(vlN(p.getX(i) * 3, p.getY(i) * 3, F.x))); g.rotateX(-Math.PI / 2); if (ry) g.rotateY(ry); g.computeVertexNormals(); g.translate(x, fl, z); vlPut(VLM.rug, g, [0.72, 0.68, 0.64], F); };
  const RED = [[0.72, 0.6, 0.56], [0.55, 0.62, 0.72], [0.78, 0.66, 0.42]], pot = (r, x, y, z, k = 1) => vlTurn(F, VLM.mud, dim([1.35, 0.85, 0.58], 0.62 * k), [[0.45, 0], [0.8, 0.25], [1, 0.75], [0.95, 1.2], [0.6, 1.65], [0.42, 1.8], [0.55, 1.95], [0.4, 1.9], [0.3, 1.2]].map(([a, b]) => [a * r, b * r]), x, y, z);
  const metal = [0.55, 0.55, 0.56], has = k => O.some(o => o.k === k && o.thru);
  const lamp = (x, z) => { vlBox(F, VLM.plank, metal, 0.012, 0.55, 0.012, x, CH - 0.4, z); vlTurn(F, VLM.plank, metal, [[0.0, 0], [0.075, 0.0], [0.08, 0.05], [0.05, 0.07]], x, CH - 0.95, z, 10); vlTurn(F, VLM.jute, [4.2, 3.6, 2.4], [[0.035, 0.07], [0.055, 0.12], [0.05, 0.19], [0.03, 0.22]], x, CH - 0.95, z, 10); vlTurn(F, VLM.plank, metal, [[0.05, 0.22], [0.07, 0.235], [0.02, 0.29], [0, 0.29]], x, CH - 0.95, z, 10); };
  const stove = (x, z) => { vlTurn(F, VLM.plank, metal, [[0.0, 0.1], [0.24, 0.1], [0.25, 0.14], [0.25, 0.62], [0.27, 0.64], [0.27, 0.67], [0, 0.69]], x, fl, z, 16); for (let i = 0; i < 3; i++) vlBox(F, VLM.plank, metal, 0.03, 0.12, 0.03, x + Math.cos(i * 2.1) * 0.2, fl + 0.06, z + Math.sin(i * 2.1) * 0.2); vlLog(F, metal, 0.06, CH - fl - 0.68, x, (CH + fl + 0.68) / 2, z, 'y'); vlBox(F, VLM.plank, [0.35, 0.33, 0.32], 0.17, 0.15, 0.03, x, fl + 0.36, z + 0.25); vlTurn(F, VLM.plank, [0.9, 0.9, 0.88], [[0.09, 0], [0.11, 0.05], [0.08, 0.13], [0.03, 0.15], [0.02, 0.18], [0, 0.18]], x, fl + 0.69, z, 12); box(x - 0.24, x + 0.24, fl - 0.2, fl + 0.7, z - 0.24, z + 0.24); };
  const bed = (x, z) => { const L = 1.85, W = 0.85, y = fl + 0.42; for (const a of [-1, 1]) for (const b of [-1, 1]) vlLog(F, wd, 0.04, 0.55, x + a * W / 2, fl + 0.27, z + b * L / 2, 'y'); for (const a of [-1, 1]) { vlLog(F, wd, 0.032, L, x + a * W / 2, y, z, 'z'); vlLog(F, wd, 0.032, W, x, y, z + a * L / 2, 'x'); } vlSoft(F, VLM.rug, RED[1], W - 0.02, 0.16, L - 0.05, x, y + 0.06, z); vlSoft(F, VLM.rug, RED[2], 0.6, 0.16, 0.34, x, y + 0.17, z - L / 2 + 0.24); box(x - W / 2, x + W / 2, fl - 0.2, y + 0.1, z - L / 2, z + L / 2); };
  const sacks = (x, z) => { for (const [a, y, b, r] of [[0, 0.17, 0, 0.1], [0.05, 0.17, 0.5, -0.1], [0.02, 0.45, 0.24, 0.25]]) vlSoft(F, VLM.jute, [0.72, 0.68, 0.62], 0.72, 0.34, 0.46, x + a, fl + y, z + b, r); box(x - 0.36, x + 0.4, fl - 0.2, fl + 0.6, z - 0.24, z + 0.74); };
  const chest = (x, z) => { const q = dim(VL_PAINT[0], 0.5); vlBox(F, VLM.plank, q, 0.95, 0.42, 0.5, x, fl + 0.25, z); vlBox(F, VLM.plank, q.map(e => e * 1.15), 1.0, 0.07, 0.54, x, fl + 0.49, z); for (const t of [-0.32, 0.32]) vlBox(F, VLM.plank, metal, 0.05, 0.5, 0.56, x + t, fl + 0.28, z); vlSoft(F, VLM.rug, RED[0], 0.8, 0.13, 0.42, x, fl + 0.59, z); vlSoft(F, VLM.rug, RED[1], 0.76, 0.12, 0.4, x, fl + 0.7, z); box(x - 0.48, x + 0.48, fl - 0.2, fl + 0.7, z - 0.26, z + 0.26); };
  const shelf = (x, z, sx) => { for (const y of [1.35, 1.75]) { vlBox(F, VLM.plank, wd, 0.24, 0.035, 1.3, x, fl + y, z); for (let i = 0; i < 4; i++) { const q = z - 0.48 + i * 0.32; if (vlR() < 0.5) pot(vlA(0.05, 0.085), x, fl + y + 0.018, q); else vlTurn(F, VLM.plank, [[1.5, 1.5, 1.5], [0.8, 0.8, 0.8], [1.4, 2.0, 2.4]][Math.floor(vlR() * 3)], [[0, 0], [0.05, 0], [0.09, 0.07], [0.095, 0.075], [0.05, 0.02], [0, 0.015]], x, fl + y + 0.018, q, 10); } } };
  const tea = (x, z) => { vlTurn(F, VLM.plank, [1.2, 1.15, 1.0], [[0, 0.022], [0.25, 0.022], [0.27, 0.045], [0.28, 0.045]], x, fl + 0.01, z, 18); vlTurn(F, VLM.plank, [1.5, 2.2, 2.6], [[0, 0], [0.06, 0], [0.085, 0.05], [0.07, 0.1], [0.035, 0.125], [0.03, 0.14], [0.01, 0.16], [0, 0.16]], x, fl + 0.035, z, 12); for (let i = 0; i < 4; i++) vlTurn(F, VLM.plank, [3, 3, 2.9], [[0, 0], [0.022, 0], [0.035, 0.045], [0.032, 0.045], [0.02, 0.01]], x + Math.cos(i * 1.4) * 0.17, fl + 0.035, z + Math.sin(i * 1.4) * 0.17, 9); };
  const seat = (x, z, len, ax) => { const c0 = pick2(RED); vlSoft(F, VLM.rug, c0, ax ? 0.66 : len, 0.15, ax ? len : 0.66, x, fl + 0.075, z); for (let i = 0, n = Math.max(1, Math.round(len / 0.95)); i < n; i++) { const q = (i + 0.5) / n * len - len / 2; vlSoft(F, VLM.rug, RED[2], ax ? 0.2 : 0.6, 0.34, ax ? 0.6 : 0.2, x + (ax ? ax * 0.25 : q), fl + 0.3, z + (ax ? q : -0.25)); } }, pick2 = a => a[Math.floor(vlR() * a.length)];
  if (big) {   // the hall of the mosque: rows of rugs, four carved posts, the niche towards Mecca
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) rug(iw / 2 - 0.08, id - 0.12, -iw + iw / 4 + i * iw / 2, -id / 2 + j * id);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * iw * 0.45, z = b * id * 0.42; vlTurn(F, VLM.plank, wd, [[0.2, 0], [0.2, 0.18], [0.13, 0.26], [0.12, 1.2], [0.14, 1.3], [0.11, 1.4], [0.1, CH - fl - 0.55], [0.17, CH - fl - 0.4], [0.26, CH - fl - 0.2], [0.26, CH - fl - 0.1]], x, fl, z, 12); box(x - 0.15, x + 0.15, fl - 0.2, CH, z - 0.15, z + 0.15); }
    { const sh = new THREE.Shape(); sh.moveTo(-0.6, 0); sh.lineTo(-0.6, 1.5); sh.quadraticCurveTo(-0.55, 2.1, 0, 2.45); sh.quadraticCurveTo(0.55, 2.1, 0.6, 1.5); sh.lineTo(0.6, 0); for (const [k, z, q] of [[1.18, 0.012, dim(VL_PAINT[0], 0.55)], [1, 0.024, [0.5, 0.49, 0.47]]]) { const g = new THREE.ShapeGeometry(sh, 8); g.scale(k, k, 1); g.translate(0, fl, -id + z); vlPut(VLM.plank, g, k > 1 ? q : dim(VL_PAINT[1], 0.3), F); } }
    vlBox(F, VLM.plank, wd, 0.5, 0.05, 0.3, 1.3, fl + 0.32, -id + 0.6, 0.35); vlBox(F, VLM.plank, wd, 0.4, 0.3, 0.05, 1.3, fl + 0.16, -id + 0.6); vlBox(F, VLM.jute, [0.9, 0.85, 0.75], 0.34, 0.05, 0.24, 1.3, fl + 0.37, -id + 0.6, 0.35); for (const x of [-iw * 0.45, iw * 0.45]) lamp(x, 0); return;
  }
  const xl = -iw, xr = px === null ? iw : px - 0.09, mid = (xl + xr) / 2, lw = xr - xl;
  if (px !== null) {   // a thin wall between the living room and the store, the passage by the front
    const g0 = id - 1.25, g1 = id - 0.2, seg = (z0, z1, y0, y1) => { vlPlane(F, VLM.mud, [z0, y0], (u, v) => [px - 0.09, v, u], [-1, 0, 0], z1 - z0, y1 - y0, wallC(y1 <= band)); vlPlane(F, VLM.mud, [z0, y0], (u, v) => [px + 0.09, v, u], [1, 0, 0], z1 - z0, y1 - y0, wallC(y1 <= band)); box(px - 0.09, px + 0.09, y0, y1, z0, z1); }, T = fl + 1.95;
    for (const [a, b] of [[fl, band], [band, CH]]) { seg(-id, g0, a, b); seg(g1, id, a, b); } seg(g0, g1, T, CH); for (const z of [g0, g1]) vlBox(F, VLM.plank, wd, 0.24, T - fl, 0.07, px, (T + fl) / 2, z); vlBox(F, VLM.plank, wd, 0.24, 0.09, g1 - g0 + 0.1, px, T, (g0 + g1) / 2);
    // the store
    const sx = (px + iw) / 2; bed(iw - 0.55, -id + 1.05); sacks(px + 0.55, -id + 0.4); for (let i = 0; i < 3; i++) pot(vlA(0.15, 0.2), px + 1.2 + i * 0.36 > iw - 1.1 ? px + 0.35 + i * 0.36 : px + 0.35 + i * 0.36, fl, -id + 1.75 + (i % 2) * 0.12); if (!has(1) || true) lamp(sx, 0.1); rug(Math.min(1.5, iw - px - 0.6), 1.7, sx, id - 1.15);
  }
  rug(Math.min(2.5, lw - 0.6), Math.min(3.2, id * 2 - 1.1), mid, 0.05); lamp(mid, 0.1);
  if (px !== null) { seat(mid + 0.2, -id + 0.4, lw - 1.3, 0); seat(xl + 0.4, 0.15, Math.max(1.2, id * 1.1), -1); stove(xr - 0.4, -id * 0.1); chest(xl + 0.62, id - 0.36); tea(mid, 0.1); }
  else { bed(xl + 0.5, -id + 1.05); stove(iw - 0.42, -id + 0.42); sacks(iw - 0.45, 0.1); tea(mid, 0.3); seat(mid + 0.25, -id + 0.4, 1.0, 0); }
  if (px !== null && !has(3)) { const g = new THREE.PlaneGeometry(1.5, 1.0, 1, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, b, a); } g.rotateY(Math.PI / 2); g.translate(xl + 0.02, fl + 1.55, 0.1); vlPut(VLM.rug, g, [0.7, 0.66, 0.62], F); }
  if (px !== null && !has(1)) shelf(iw - 0.14, id - 1.3); else if (px === null && !has(3)) shelf(xl + 0.14, id - 0.95);
}
function vlHouse(x, z, w, d, h, rot, k) {
  vlSeed(x, z); const W = rot ? d : w, D = rot ? w : d, y = heightAt(x, z) - 0.4, H = h + 0.42;
  const F = { x, y, z, ry: k * Math.PI / 2 }, big = w > 11, hue = vlR(), br = vlA(0.92, 1.16), tint = [lerp(1.06, 0.98, hue) * br, lerp(1.0, 0.97, hue) * br, lerp(0.84, 0.92, hue) * br], paint = VL_PAINT[Math.floor(vlR() * VL_PAINT.length)].map(q => q * vlA(0.8, 1.1));
  // the floor lies over the highest ground under the house; on a steep slope, or too low inside, it stays a block
  let top = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) top = Math.max(top, heightAt(x + i * W / 4.4, z + j * D / 4.4)); const f0 = Math.max(0.45, top - y + 0.04), room = f0 < 1.0 && H - 0.1 - f0 > 2.3 && Math.min(w, d) > 4, fl = room ? f0 : 0.45, CH = big ? H - 0.1 : Math.min(H - 0.1, fl + 2.9);
  const O = [], dw = big ? 1.7 : 1.05, dx = big ? 0 : -w * vlA(0.12, 0.24), wn = (kk, u, ww, v0, hh, shut = false) => { const e = v0 > h - 1 && h > 4.4 && !big ? 0 : fl - 0.45, v1 = v0 + hh + e; O.push({ k: kk, u0: +(u - ww / 2).toFixed(3), u1: +(u + ww / 2).toFixed(3), v0: +(v0 + e).toFixed(3), v1: +v1.toFixed(3), shut, paint, half: (kk % 2 ? w : d) / 2, thru: room && v1 < CH - 0.08 }); };
  wn(0, dx, dw, 0.45, big ? 2.5 : 1.95); O[0].door = true;
  if (big) for (const s of [-1, 1]) wn(0, s * 3.6, 1.0, 1.4, 1.5, true); else { wn(0, w * 0.24, 0.8, 1.35, 0.95, vlR() < 0.65); if (w > 8.4) wn(0, -w * 0.4, 0.6, 1.4, 0.75); }
  if (vlR() < 0.6) wn(1, vlA(-0.6, 0.6), 0.55, 1.7, 0.6, vlR() < 0.3); if (vlR() < 0.45) wn(3, vlA(-0.6, 0.6), 0.55, 1.7, 0.6); if (vlR() < 0.5) wn(2, big ? 3 : w * vlA(0.2, 0.3), 0.4, 2.0, 0.35);
  if (h > 4.4 && !big) { wn(0, 0.0 - w * 0.02 + 0.6, 0.6, h - 0.9, 0.7, true); }   // a tall one has a window upstairs
  VL.fr && VL.fr.push([x, z, k, w, d, y + fl, room, dx]); { const a = k * Math.PI / 2, q = d / 2 + 0.5; O[0].rise = fl + y - heightAt(x + dx * Math.cos(a) + q * Math.sin(a), z - dx * Math.sin(a) + q * Math.cos(a)); } vlShell(F, w, d, H, O, tint);
  for (const o of O) vlOpening(F, o, (o.k % 2 ? w : d) / 2 - (o.v0 + o.v1) / 2 * 0.022 - 0.03, tint);
  // the stone footing, the beams, the gutter
  const f = [1.0, 0.95, 0.86]; for (const s of [-1, 1]) { vlBox(F, VLM.stone, f, 0.2, 0.62, d + 0.06, s * (w / 2 - 0.06), 0.31, 0, 0, 0, 0, 1.9); vlBox(F, VLM.stone, f, s < 0 ? w : w / 2 - dx - dw / 2, 0.62, 0.2, s < 0 ? 0 : (w / 2 + dx + dw / 2) / 2, 0.31, s * (d / 2 - 0.06), 0, 0, 0, 1.9); } vlBox(F, VLM.stone, f, w / 2 + dx - dw / 2, 0.62, 0.2, (dx - dw / 2 - w / 2) / 2, 0.31, d / 2 - 0.06, 0, 0, 0, 1.9);
  const wd = VL_WOOD[Math.floor(vlR() * 3)], nb = Math.round(w / 0.85), veil = !big && w > 6.5 && vlR() < 0.55;
  for (let i = 0; i < nb; i++) vlLog(F, wd.map(q => q * vlA(0.75, 1.1)), vlA(0.06, 0.085), 0.75, -w / 2 + 0.5 + i * (w - 1) / (nb - 1), H - 0.2 + vlA(-0.02, 0.02), d / 2 + vlA(0.02, 0.12), 'z');
  { const s = vlR() < 0.5 ? 1 : -1; for (const t of [-1, 1]) vlBox(F, VLM.plank, wd, 0.03, 0.12, 0.7, s * w * 0.38 + t * 0.07, H + 0.12, d / 2 + 0.3, 0.08); vlBox(F, VLM.plank, wd, 0.16, 0.03, 0.7, s * w * 0.38, H + 0.07, d / 2 + 0.3, 0.08); }
  if (veil) {   // an awning of poles and brushwood on forked posts
    const vw = w * 0.62, vx = dx * 0.4, Y = 2.55, dp = 1.7; for (const s of [-1, 0, 1]) vlLog(F, wd, 0.075, Y, vx + s * (vw / 2 - 0.1), Y / 2, d / 2 + dp, 'y'); vlLog(F, wd, 0.075, vw + 0.4, vx, Y, d / 2 + dp, 'x');
    for (let i = 0; i < 7; i++) vlLog(F, wd, 0.045, dp + 0.45, vx + (i / 6 - 0.5) * vw, Y + 0.16, d / 2 + dp / 2 + 0.08, 'z', 0.09);
    const g = new THREE.BoxGeometry(vw + 0.3, 0.11, dp + 0.4, 8, 1, 3), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, p.getY(i) + 0.05 * vlN(p.getX(i) * 3, x, p.getZ(i) * 3)); uv.setXY(i, p.getX(i) / 1.4, p.getZ(i) / 1.4); } g.computeVertexNormals(); g.rotateX(0.09); g.translate(vx, Y + 0.27, d / 2 + dp / 2 + 0.08); vlPut(VLM.straw, g, [1.25, 1.02, 0.95], F);
  }
  // what stands about: a ladder to the roof, firewood, jars, a heap of straw on the roof
  if (!big && vlR() < 0.5) { const s = vlR() < 0.5 ? 1 : -1, L = H + 0.75, zz = vlA(-d * 0.25, d * 0.1); for (const t of [-1, 1]) { const g = new THREE.CylinderGeometry(0.03, 0.036, L, 6); g.rotateZ(s * 0.2); g.translate(s * (w / 2 + 0.38), L / 2 - 0.02 + 0.3, zz + t * 0.22); vlPut(VLM.plank, g, wd, F); } for (let i = 0; i < 9; i++) { const t = (i + 0.7) / 9.5, yy = 0.3 + t * L * 0.98; vlLog(F, wd, 0.022, 0.5, s * (w / 2 + 0.38 + (0.5 - t) * L * 0.2), yy, zz, 'z'); } }
  if (!big && vlR() < 0.55) { const s = dx < 0 ? 1 : -1, n = 4, bx = s * (w / 2 - 0.9); for (let r = 0; r < n; r++) for (let i = 0; i < 7 - r; i++) vlLog(F, wd.map(q => q * vlA(0.6, 1.1)), vlA(0.05, 0.07), 0.6, bx + (i - (6 - r) / 2) * 0.135, 0.46 + r * 0.115, d / 2 + 0.42 + vlA(-0.04, 0.04), 'z'); }
  if (vlR() < 0.6) for (let i = 0, n = 1 + Math.floor(vlR() * 3); i < n; i++) { const r = vlA(0.16, 0.24), g = new THREE.LatheGeometry([[0.45, 0], [0.8, 0.25], [1, 0.75], [0.95, 1.2], [0.6, 1.65], [0.42, 1.8], [0.55, 1.95], [0.4, 1.9]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 12); g.translate(dx + dw / 2 + 0.45 + i * 0.5, 0.42, d / 2 + 0.38 + vlA(0, 0.15)); vlPut(VLM.mud, g, [1.35, 0.85, 0.58], F); }
  if (!big && vlR() < 0.4) { const g = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + 0.12 * vlN(p.getY(i) * 5, x, p.getZ(i) * 4)), p.getY(i) * (0.6 + 0.12 * vlN(p.getX(i) * 4, z, 0)), p.getZ(i)); g.computeVertexNormals(); g.scale(1.1, 1, 0.8); g.translate(vlA(-0.2, 0.2) * w, H + 0.02, -d * 0.12); vlPut(VLM.straw, g, [1.5, 1.2, 1.05], F); }
  const b = solid(x - W / 2, x + W / 2, z - D / 2, z + D / 2, y, y + h + 0.7, 'house'); if (room) { b.room = true; b.fl = y + fl; b.cl = { x, z, y, ry: F.ry, w, d, fl: y + fl, ch: y + CH, tint, op: O.filter(o => o.thru).map(o => { const a = F.ry + o.k * Math.PI / 2, nx = Math.round(Math.sin(a)), nz = Math.round(Math.cos(a)), u = (o.u0 + o.u1) / 2; return { al: nx ? 1 : 0, dir: nx || nz, a: nx ? z - nx * u : x + nz * u, hw: (o.u1 - o.u0) / 2 }; }) }; b.wins = O.filter(o => o.pass).map(o => { const a = F.ry + o.k * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), u = (o.u0 + o.u1) / 2; return { x: x + nx * o.half + nz * u, z: z + nz * o.half - nx * u, nx, nz, hw: (o.u1 - o.u0) / 2, y: y + o.v0, h: o.v1 - o.v0 }; }); VL.tile = F; vlRoom(F, w, d, h, H, O, tint, fl, CH, big); VL.tile = null; }
}
// Places are laid out at random and their parts could cross; the old blocks hid it, rooms would not. So houses and walls are
// noted down first and built together: the mosque stands where it is, a hut in the way moves aside, walls stop at a house.
const _vlDuval = duval;
house = function (x, z, w, d, h, rot) {
  let yard = null; if (VL.last.length >= 4) { const L = VL.last.slice(-4), Y = [Math.min(...L.map(q => q[0])), Math.max(...L.map(q => q[1])), Math.min(...L.map(q => q[2])), Math.max(...L.map(q => q[3]))]; if (x > Y[0] && x < Y[1] && z > Y[2] && z < Y[3] && w < 11.5) yard = Y; }
  VL.hs.push({ x, z, w, d, h, rot, yard });
};
duval = function (x0, z0, x1, z1, gapAt = -1, H = 2.7, mat = MAT.adobeDark, T = 0.6) {
  if (mat !== MAT.adobeDark) return _vlDuval(x0, z0, x1, z1, gapAt, H, mat, T);
  VL.last.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]); if (VL.last.length > 4) VL.last.shift(); VL.ws.push([x0, z0, x1, z1, gapAt, H, mat, T]);
};
function vlBuild() {
  const hs = VL.hs.splice(0), ws = VL.ws.splice(0), done = []; VL.last.length = 0; if (!hs.length && !ws.length) return;
  hs.sort((a, b) => (b.w > 11.5) - (a.w > 11.5)); const blocks = BLD.filter(b => b.y1 - b.y0 > 1.5 && b.kind !== 'rock');   // sort() is stable
  const R = (o, x, z, m) => { const W = (o.rot ? o.d : o.w) / 2 + m, D = (o.rot ? o.w : o.d) / 2 + m; return [x - W, x + W, z - D, z + D]; }, hit = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const lines = ws.map(([x0, z0, x1, z1, , , , T]) => [Math.min(x0, x1) - T / 2, Math.max(x0, x1) + T / 2, Math.min(z0, z1) - T / 2, Math.max(z0, z1) + T / 2]), solids = blocks.map(b => [b.x0, b.x1, b.z0, b.z1]), doors = [];
  const free = (o, x, z, m) => { const q = R(o, x, z, m); return !done.some(e => hit(q, e)) && !doors.some(e => hit(q, e)) && !solids.some(b => hit(q, b)) && (!o.yard || q[0] > o.yard[0] - 0.2 && q[1] < o.yard[1] + 0.2 && q[2] > o.yard[2] - 0.2 && q[3] < o.yard[3] + 0.2); };
  // the ground before the door on side k: 1.8 m of it must stay open
  const zone = (o, x, z, k) => { const a = k * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), big = o.w > 11, u0 = big ? -1.1 : -o.w * 0.24 - 0.7, u1 = big ? 1.1 : -o.w * 0.12 + 0.7, v0 = o.d / 2 + 0.05, v1 = o.d / 2 + 1.8, X = [u0 * c + v0 * s, u1 * c + v1 * s], Z = [-u0 * s + v0 * c, -u1 * s + v1 * c]; return [x + Math.min(...X), x + Math.max(...X), z + Math.min(...Z), z + Math.max(...Z)]; };
  const side = (o, x, z) => {   // looks into the yard if it can
    let k = o.rot ? 1 : 0; if (o.yard) { const [a, b, c, e] = o.yard; if ((o.rot ? (a + b) / 2 - x : (c + e) / 2 - z) < 0) k += 2; }
    for (const t of [k, (k + 2) % 4]) { const q = zone(o, x, z, t); if (![...done, ...lines, ...solids].some(e => hit(q, e))) return t; } return -1;
  };
  for (const o of hs) {
    let at = null, k = -1; if (o.w > 11.5) { at = [o.x, o.z]; k = Math.max(o.rot ? 1 : 0, side(o, o.x, o.z)); }
    for (let i = 0; i < 90 && !at; i++) { const g = Math.floor((i - 1) / 12), r = i ? 0.6 + g * 1.3 : 0, a = i * Math.PI / 6 + g * 0.26, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (free(o, x, z, i ? 0.45 : 0.05) && (!i || Math.abs(x - roadX(z)) > 9) && (k = side(o, x, z)) >= 0) at = [x, z]; }
    if (!at) { VL.skip = (VL.skip || 0) + 1; continue; } done.push(R(o, ...at, 0)); doors.push(zone(o, ...at, k)); vlHouse(...at, o.w, o.d, o.h, o.rot, k);
  }
  for (const [x0, z0, x1, z1, gap, H, mat, T] of ws) {   // cut a wall where it runs through a house
    const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), a0 = along ? Math.min(x0, x1) : Math.min(z0, z1), len = Math.hypot(x1 - x0, z1 - z0), c = along ? z0 : x0; let S = [[0, len]];
    for (const e of done) { const [u0, u1, v0, v1] = along ? e : [e[2], e[3], e[0], e[1]]; if (c + T * 0.55 < v0 + 0.02 || c - T * 0.55 > v1 - 0.02) continue; const p = u0 - a0 + 0.12, q = u1 - a0 - 0.12, deep = c > v0 + 0.3 && c < v1 - 0.3; if (!deep) continue; S = S.flatMap(([a, b]) => q <= a || p >= b ? [[a, b]] : [[a, p], [q, b]].filter(t => t[1] - t[0] > 0.4)); }
    for (const [a, b] of S) { const g = gap >= 0 && gap - 2.3 > a && gap + 2.3 < b ? gap - a : -1; along ? vlDuval(a0 + a, z0, a0 + b, z0, g, H, mat, T) : vlDuval(x0, a0 + a, x0, a0 + b, g, H, mat, T); }
  }
}
const _vlFlush = flushBuildings, _vlHash = hashBuildings; flushBuildings = () => { vlBuild(); _vlFlush(); vlTiles(); }; hashBuildings = () => { vlBuild(); _vlHash(); };
function vlDuval(x0, z0, x1, z1, gapAt, H, mat, T) {
  vlSeed(x0 + x1, z0 - z1); const len = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0), segs = gapAt < 0 ? [[0, len]] : [[0, gapAt - 1.8], [gapAt + 1.8, len]], hue = vlR(), br = vlA(0.95, 1.12), tint = [1.02 * br, 0.98 * br, lerp(0.83, 0.91, hue) * br];
  for (const [a, b] of segs) {
    if (b - a < 0.5) continue; const m = (a + b) / 2, l = b - a, cx = along ? Math.min(x0, x1) + m : x0, cz = along ? z0 : Math.min(z0, z1) + m;
    const y = Math.min(heightAt(cx - (along ? l / 2 : 0), cz - (along ? 0 : l / 2)), heightAt(cx + (along ? l / 2 : 0), cz + (along ? 0 : l / 2)), heightAt(cx, cz)) - 0.5, hh = H + 0.5, t = T / 2 + 0.03;
    // the section of the wall: a spread foot, a lean, a round worn top
    const prof = [[t + 0.05, 0], [t + 0.03, 0.75], [t, 1.25], [t * 0.9, hh * 0.68], [t * 0.86, hh - 0.2], [t * 0.62, hh - 0.04], [0, hh + 0.05], [-t * 0.62, hh - 0.04], [-t * 0.86, hh - 0.2], [-t * 0.9, hh * 0.68], [-t, 1.25], [-t - 0.03, 0.75], [-t - 0.05, 0]], np = prof.length, n = Math.max(2, Math.round(l / 1.3)), P = [], U = [], C = [], I = [];
    const bite = i => Math.max(0, vlN(i * 1.3 + x0, z0, 3) - 0.35) * 0.55;   // where the rain has eaten the top
    for (let i = -1; i <= n + 1; i++) { const e = i < 0 || i > n, k = clamp(i, 0, n), q = (k / n - 0.5) * l, wx = cx + (along ? q : 0), wz = cz + (along ? 0 : q); let run = 0; for (let j = 0; j < np; j++) {
      let [o, v] = prof[j]; if (j) run += Math.hypot(o - prof[j - 1][0], v - prof[j - 1][1]); const top = v > hh - 0.5; if (top) v -= bite(k) - 0.06 * vlN(wx * 1.1, 2, wz * 1.1); if (e) { o *= 0.001; } const s = Math.sign(prof[j][0]); o += s * (e ? 0 : 0.05 * vlN(wx * 0.8, v * 1.1 + s * 3, wz * 0.8));
      P.push(cx + (along ? q : o), y + v, cz + (along ? o : q)); U.push(q / 2.6 + (e ? 0.1 : 0), run / 2.6); const g = lerp(0.6, 1, smooth(0.5, 1.35, v + 0.3 * vlN(wx * 1.3, s, wz * 1.3))) * (1 + 0.13 * vlN(wx * 0.5, v * 0.7, wz * 0.5 + s)) * (top ? 1.1 : 1); C.push(tint[0] * g, tint[1] * g, tint[2] * g); } }
    const N = n + 2; for (let i = 0; i < N; i++) for (let j = 0; j < np - 1; j++) { const A = i * np + j, B = A + 1, D = A + np, E = D + 1; along ? I.push(A, D, E, A, E, B) : I.push(A, E, D, A, B, E); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); addGeo(VLM.mud, g);
    solid(cx - (along ? l / 2 : T / 2), cx + (along ? l / 2 : T / 2), cz - (along ? T / 2 : l / 2), cz + (along ? T / 2 : l / 2), y, y + hh, 'wall');
  }
  if (gapAt >= 0 && H > 2) {   // the gate: pillars, two poles over it, plank leaves thrown open
    const gx = along ? Math.min(x0, x1) + gapAt : x0, gz = along ? z0 : Math.min(z0, z1) + gapAt, y = heightAt(gx, gz) - 0.3, F = { x: gx, y, z: gz, ry: along ? 0 : Math.PI / 2 }, wd = VL_WOOD[Math.floor(vlR() * 3)], pt = VL_PAINT[Math.floor(vlR() * 5)], hg = H + 0.45, sd = vlR() < 0.5 ? 1 : -1;
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(T * 0.62, T * 0.74, hg, 10, 3), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const q = 1 + 0.06 * vlN(p.getX(i) * 4, p.getY(i) * 2 + gx, p.getZ(i) * 4); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); u.setXY(i, u.getX(i) * 1, u.getY(i) * hg / 2.6); } g.computeVertexNormals(); g.translate(s * 2.05, hg / 2, 0); vlPut(VLM.mud, g, tint, F); }
    for (const t of [-1, 1]) vlLog(F, wd, 0.085, 4.7, 0, H - 0.02, t * 0.13, 'x');
    for (const s of [-1, 1]) { const Q = { x: gx + Math.cos(F.ry) * s * 1.78 + Math.sin(F.ry) * sd * T * 0.8, y, z: gz - Math.sin(F.ry) * s * 1.78 + Math.cos(F.ry) * sd * T * 0.8, ry: F.ry - s * sd * vlA(0.06, 0.3) }; vlBox(Q, VLM.plank, pt, 1.7, 2.1, 0.06, s * 0.9, 1.42, 0); for (const yy of [0.75, 1.42, 2.1]) for (const t of [-1, 1]) vlBox(Q, VLM.plank, wd, 1.66, 0.12, 0.035, s * 0.9, yy, t * 0.045); }
  }
}
// the mosque, the minaret, the towers of the fort: the same clay
for (const k in VLM) natCap(VLM[k]);
// smooth clay, with patches where it has cracked and fallen away: placed by the world, so the pattern never repeats
const VL_U = { t: { value: tex('mud') }, n: { value: tex('mud_n', 1, false) } };
function vlClay(m) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (sh, r) => {
    old.call(m, sh, r); sh.uniforms.vlT = VL_U.t; sh.uniforms.vlNm = VL_U.n;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D vlT, vlNm; float vlP; vec2 vlQ;
      float vlH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float vlV(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(vlH(i), vlH(i + vec3(1, 0, 0)), f.x), mix(vlH(i + vec3(0, 1, 0)), vlH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(vlH(i + vec3(0, 0, 1)), vlH(i + vec3(1, 0, 1)), f.x), mix(vlH(i + vec3(0, 1, 1)), vlH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', `{ float a = vlV(vCapW * vec3(0.42, 0.6, 0.42)), b = vlV(vCapW * 1.7 + 9.0); vlP = smoothstep(0.5, 0.68, a * 0.75 + b * 0.25); vlQ = vUv * 0.83 + 0.37;
        vec3 c0 = mapTexelToLinear(texture2D(map, vUv)).rgb, c1 = mapTexelToLinear(texture2D(vlT, vlQ)).rgb; float l0 = dot(c0, vec3(0.3, 0.59, 0.11)); c0 = mix(vec3(l0), c0, 0.62) * vec3(1.3, 1.27, 1.25);
        diffuseColor.rgb *= mix(c0, c1 * vec3(1.02, 0.93, 0.8), vlP) * (0.86 + 0.3 * vlV(vCapW * 0.23 + 4.0)); }`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vUv \)/g, 'mix(texture2D(normalMap, vUv), texture2D(vlNm, vlQ), vlP)'));
  };
  m.customProgramCacheKey = () => 'clay' + key; m.needsUpdate = true;
}
vlClay(VLM.mud); for (const m of [MAT.adobe, MAT.adobeDark]) { m.color.set(m === MAT.adobe ? 0xffffff : 0xf2ece2).convertSRGBToLinear(); vlClay(m); }

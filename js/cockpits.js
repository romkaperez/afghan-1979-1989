'use strict';
// ======================= A COCKPIT FOR EVERY AIRCRAFT =======================
// models.js has the common builders; here each aircraft gets its own panel, sight, glazing and controls, a plate with its
// name and working instruments: air speed, artificial horizon, height. Everything is built round the eye, looking along -Z.
const CK_TEX = {};
function ckTex(key, w, h, draw) {
  if (CK_TEX[key]) return CK_TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return CK_TEX[key] = t;
}
const CK_MAT = {};
const ckMat = (key, w, h, draw, o) => CK_MAT[key] || (CK_MAT[key] = new THREE.MeshBasicMaterial(Object.assign({ map: ckTex(key, w, h, draw) }, o)));
const ckPlane = (par, w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); par.add(m); return m; };
// the round face of a working dial; n marks with figures over `sweep` radians from `from`
function ckFace(key, unit, figs, from, sweep, west) {
  return ckMat('face' + key, 256, 256, x => {
    x.fillStyle = west ? '#26282a' : '#161a19'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#0a0c0b'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill();
    x.strokeStyle = west ? '#55585a' : '#a9aca2'; x.lineWidth = 7; x.stroke();
    x.strokeStyle = x.fillStyle = '#f0f0e2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 30px sans-serif';
    const n = figs.length - (sweep > 6.2 ? 0 : 1);
    for (let i = 0; i <= n * 5; i++) { const a = from + sweep * i / (n * 5), big = i % 5 === 0; x.lineWidth = big ? 6 : 2.5; x.beginPath(); x.moveTo(128 + Math.cos(a) * (big ? 92 : 100), 128 + Math.sin(a) * (big ? 92 : 100)); x.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.stroke(); }
    figs.forEach((f, i) => { const a = from + sweep * i / n; x.fillText(f, 128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72); });
    x.font = '20px sans-serif'; x.fillText(unit, 128, 172);
  });
}
const ckNeedle = (par, len, w, col) => { const p = grp(par, 0, 0, 0.004), geo = new THREE.PlaneGeometry(len, w); geo.translate(len * 0.4, 0, 0); p.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col }))); return p; };
const CK_A0 = Math.PI * 0.75, CK_SW = Math.PI * 1.5;
// the three working instruments on a panel: speed on the left, the horizon at (x, y), height on the right
function ckLive(g, par, x, y, r, vmax, west, gap = 2.15, z = 0.04) {
  const top = Math.ceil(vmax * 3.6 / 500) * 5, figs = []; for (let i = 0; i <= 5; i++) figs.push(String(Math.round(top * i / 5 * 10) / 10));   // hundreds of km/h
  const box = (px, mat) => { const q = grp(par, px, y, z); q.add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), mat)); return q; };
  const S = box(x - r * gap, ckFace('v' + top + west, 'km/h ×100', figs, CK_A0, CK_SW, west)), A = box(x + r * gap, ckFace('alt' + west, 'm', ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], -Math.PI / 2, Math.PI * 2, west));
  const src = ckTex(west ? 'adiW' : 'adiS', 128, 512, (c, w, h) => {
    c.fillStyle = west ? '#8fa3ad' : '#3f8fc4'; c.fillRect(0, 0, w, h / 2); c.fillStyle = west ? '#1d1c1a' : '#7a4f2a'; c.fillRect(0, h / 2, w, h / 2);
    c.fillStyle = '#fff'; c.fillRect(0, h / 2 - 2, w, 4); for (let i = 1; i < 9; i++) for (const s of [-1, 1]) { const L = i % 2 ? 22 : 46; c.fillRect(w / 2 - L / 2, h / 2 + s * i * 28 - 1, L, 2.5); }
  });
  const map = src.clone(); map.needsUpdate = true; map.repeat.set(1, 0.25); map.offset.set(0, 0.375);
  const H = box(x, new THREE.MeshBasicMaterial({ map })), ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.94, r * 1.12, 32), smat(west ? 0x3a3d3f : 0x1c1d1e, 0.6)); ring.position.set(x, y, z + 0.003); par.add(ring);
  const ym = smat(0xf0a51e, 0.6), sy = grp(par, x, y, z + 0.004); for (const s of [-1, 1]) ckPlane(sy, r * 0.5, r * 0.09, ym, s * r * 0.55, 0, 0); ckPlane(sy, r * 0.12, r * 0.12, ym, 0, 0, 0);
  g.userData.live = { map, H, top: top / 0.036, v: ckNeedle(S, r * 0.85, r * 0.08, 0xf4f4e8), k: ckNeedle(A, r * 0.55, r * 0.14, 0xf4f4e8), h: ckNeedle(A, r * 0.88, r * 0.07, 0xffc23a) };
}
function ckUpdate(u) {
  const L = u.m.cock.userData.live; if (!L) return;
  const alt = Math.max(0, u.pos.y - groundY(u.pos.x, u.pos.z)), sp = u.cls === 'heli' ? Math.hypot(u.vel.x, u.vel.z) : Math.abs(u.speed);
  L.v.rotation.z = -(CK_A0 + CK_SW * clamp(sp / L.top, 0, 1));
  L.h.rotation.z = Math.PI / 2 - alt / 1000 * Math.PI * 2; L.k.rotation.z = Math.PI / 2 - alt / 10000 * Math.PI * 2;
  L.H.rotation.z = -u.roll; L.map.offset.y = clamp(0.375 + u.pitch * 0.32, 0, 0.75);
}
const _ckSonic = updateSonic;
updateSonic = function (dt) {
  _ckSonic(dt); const u = PL.veh, on = u && u.m.cock && u.m.cock.visible ? u : null;
  if (CK_CUT.u !== on) { if (CK_CUT.u) { ckHull(CK_CUT.u, false); if (CK_CUT.u !== u) CK_CUT.u.m.cock.visible = false; } CK_CUT.u = on; if (on) ckHull(on, true); }
  if (on && u.alive) ckUpdate(u);
};
// The outer model is cut open round the pilot while he looks from inside: no nose or canopy glass through the panel.
const CK_CUT = { u: null };
function ckHull(u, on) {
  if (!u.m.cock.userData.box) return;
  if (!u.m.cut) {
    u.m.cut = []; u.root.updateMatrixWorld(true); const inv = u.root.matrixWorld.clone().invert(), e = u.m.eye, B = u.m.cock.userData.box, M4 = new THREE.Matrix4();
    const box = [e.x + B[0], e.y - 1.15, e.z - 1.2, e.x + B[1], e.y + B[2], e.z + 1.3], clear = [e.x - 3, e.y - 1.15, e.z - 6, e.x + 3, e.y + 2, e.z + 6];
    u.root.traverse(m => {
      if (!m.isMesh || !m.geometry.attributes.position || Array.isArray(m.material)) return;
      for (let q = m; q; q = q.parent) if (q === u.m.cock) return;
      const cut = ckSubtract(m.geometry, M4.multiplyMatrices(inv, m.matrixWorld), m.material.transparent ? clear : box); if (cut) u.m.cut.push([m, m.geometry, cut]);
    });
  }
  for (const [m, full, cut] of u.m.cut) m.geometry = on ? cut : full;
}
// the geometry without what lies inside the box (given in the space the matrix leads to); null: nothing is inside
function ckSubtract(geo, mat, b) {
  const G = geo.index ? geo.toNonIndexed() : geo, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, out = [], v = V3(); let hit = false;
  const mix = (a, c, t) => a.map((q, i) => q + (c[i] - q) * t);
  for (let i = 0; i < P.count; i += 3) {
    let poly = [];   // a corner: position in the box's space, then the mesh's own position, normal, uv
    for (let j = i; j < i + 3; j++) { v.fromBufferAttribute(P, j).applyMatrix4(mat); poly.push([v.x, v.y, v.z, P.getX(j), P.getY(j), P.getZ(j), N ? N.getX(j) : 0, N ? N.getY(j) : 1, N ? N.getZ(j) : 0, U ? U.getX(j) : 0, U ? U.getY(j) : 0]); }
    const tri = poly, parts = [];
    for (let k = 0; k < 6 && poly.length; k++) {   // plane by plane: what is outside is kept, the rest goes on to the next plane
      const ax = k % 3, sg = k < 3 ? 1 : -1, d = q => (q[ax] - b[k]) * sg, ins = [], outs = [];
      for (let j = 0; j < poly.length; j++) { const a = poly[j], c = poly[(j + 1) % poly.length], da = d(a), dc = d(c); (da >= 0 ? ins : outs).push(a); if (da >= 0 !== dc >= 0) { const m = mix(a, c, da / (da - dc)); ins.push(m); outs.push(m); } }
      if (outs.length > 2) parts.push(outs); poly = ins;
    }
    if (poly.length > 2) { hit = true; for (const q of parts) for (let j = 1; j < q.length - 1; j++) out.push(q[0], q[j], q[j + 1]); } else out.push(...tri);
  }
  if (!hit) return null;
  const g = new THREE.BufferGeometry(), at = (o, n) => { const a = new Float32Array(out.length * n); out.forEach((q, i) => { for (let j = 0; j < n; j++) a[i * n + j] = q[o + j]; }); return new THREE.BufferAttribute(a, n); };
  g.setAttribute('position', at(3, 3)); g.setAttribute('normal', at(6, 3)); g.setAttribute('uv', at(9, 2)); return g;
}
const _ckRemove = removeUnit;
removeUnit = function (u) { _ckRemove(u); if (CK_CUT.u === u) CK_CUT.u = null; if (u.m.cut) { for (const c of u.m.cut) c[2].dispose(); u.m.cut = null; } };
// the closed foot well under the panel; also tells how wide the opening in the hull is
function ckWell(g, x0, x1, top, y, z, mat) {
  const w = x1 - x0, cx = (x0 + x1) / 2, k = grp(g);
  part(k, BOX(w, 0.04, 2 - z), mat, cx, y, (z + 1.4) / 2); part(k, BOX(w, -0.3 - y, 0.04), mat, cx, (y - 0.3) / 2, z);
  for (const x of [x0, x1]) part(k, BOX(0.04, -0.45 - y, 1.2 - z), mat, x, (y - 0.45) / 2, (z + 1.2) / 2);
  bake(k); g.userData.box = [x0 - 0.06, x1 + 0.06, top + 0.3];
}
// the plate with the aircraft's name on the glare shield
function ckPlate(g, text, x, y, z, west, w = 0.17) {
  ckPlane(g, w, w * 0.2, ckMat('plate' + text, 320, 64, (c, W, H) => {
    c.fillStyle = west ? '#1b1c1d' : '#d9d6c6'; c.fillRect(0, 0, W, H); c.strokeStyle = west ? '#b9bcbe' : '#2a2a26'; c.lineWidth = 4; c.strokeRect(5, 5, W - 10, H - 10);
    c.fillStyle = west ? '#e8e8e0' : '#1a1a18'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 3, W - 30);
  }), x, y, z);
}
// screens: a radar scope, a western display, vertical engine tapes, the television picture of a B-52, a moving map
const CK_SCR = {
  radar: x => { x.fillStyle = '#04140a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#2fae58'; x.lineWidth = 2; for (const r of [30, 60, 90]) { x.beginPath(); x.arc(64, 122, r, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); } for (const a of [1.25, 1.5, 1.75]) { x.beginPath(); x.moveTo(64, 122); x.lineTo(64 + Math.cos(a * Math.PI) * 108, 122 + Math.sin(a * Math.PI) * 108); x.stroke(); } x.fillStyle = '#a8ffbe'; x.fillRect(76, 50, 9, 4); x.fillRect(42, 74, 9, 4); },
  vdi: x => { x.fillStyle = '#0a1a10'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#123c20'; x.fillRect(0, 66, 128, 62); x.strokeStyle = '#6dff94'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 66); x.lineTo(128, 66); x.moveTo(40, 58); x.lineTo(56, 58); x.lineTo(64, 68); x.lineTo(72, 58); x.lineTo(88, 58); x.stroke(); x.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(64 + i * 8, 66); x.lineTo(64 + i * 34, 128); x.stroke(); } },
  hsd: x => { x.fillStyle = '#07130c'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#6dff94'; x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); x.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); x.stroke(); } x.beginPath(); x.moveTo(64, 34); x.lineTo(64, 92); x.moveTo(50, 66); x.lineTo(78, 66); x.stroke(); },
  tape: x => { x.fillStyle = '#101213'; x.fillRect(0, 0, 128, 128); [70, 74, 68, 72, 48, 52].forEach((h, i) => { const X = 8 + i * 20; x.fillStyle = '#2c2f30'; x.fillRect(X, 8, 12, 112); x.fillStyle = i < 4 ? '#f2f2e6' : '#ffb52e'; x.fillRect(X, 120 - h, 12, h); x.fillStyle = '#d6402c'; x.fillRect(X, 18, 12, 3); }); },
  tv: x => { const s = x.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#5d6a5c'); s.addColorStop(0.5, '#a9b8a4'); s.addColorStop(0.52, '#3b463a'); s.addColorStop(1, '#6b7a68'); x.fillStyle = s; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#eaffea'; x.lineWidth = 2; x.beginPath(); x.moveTo(20, 64); x.lineTo(52, 64); x.moveTo(76, 64); x.lineTo(108, 64); x.moveTo(64, 50); x.lineTo(64, 78); x.stroke(); },
  map: x => { x.fillStyle = '#b8a878'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#7d6a3e'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 16 + i * 20); x.bezierCurveTo(40, i * 24, 80, 40 + i * 18, 128, 8 + i * 22); x.stroke(); } x.strokeStyle = '#2d5f8e'; x.lineWidth = 4; x.beginPath(); x.moveTo(20, 0); x.bezierCurveTo(50, 50, 30, 80, 90, 128); x.stroke(); x.strokeStyle = '#c0261c'; x.beginPath(); x.moveTo(64, 10); x.lineTo(64, 118); x.stroke(); },
};
function ckScreen(par, kind, x, y, w, h, round, frame) {
  const m = ckMat('scr' + kind, 128, 128, CK_SCR[kind]);
  if (round) { const r = w / 2, s = new THREE.Mesh(new THREE.CircleGeometry(r, 28), m); s.position.set(x, y, 0.045); par.add(s); const q = new THREE.Mesh(new THREE.RingGeometry(r, r * 1.2, 28), frame); q.position.set(x, y, 0.046); par.add(q); }
  else { part(par, BOX(w + 0.03, h + 0.03, 0.02), frame, x, y, 0.032); ckPlane(par, w, h, m, x, y, 0.044); }
}
// small dials in rows: [x, y] pairs of a grid
const ckGrid = (x0, y0, nx, ny, dx, dy) => { const o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.push([x0 + i * dx, y0 - j * dy]); return o; };
const ckSight = kind => ckMat('sight' + kind, 128, 128, x => {
  x.strokeStyle = x.fillStyle = kind === 'gyro' ? '#f08a10' : '#1fae4c'; x.lineWidth = 3;
  if (kind === 'gyro') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.save(); x.translate(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); x.rotate(a + Math.PI / 4); x.fillRect(-4, -4, 8, 8); x.restore(); } x.beginPath(); x.arc(64, 64, 4, 0, 7); x.fill(); return; }   // the ring of diamonds of a gyro sight
  x.beginPath(); x.arc(64, 64, 32, 0, 7); x.moveTo(64, 56); x.lineTo(64, 72); x.moveTo(56, 64); x.lineTo(72, 64); for (let i = -2; i <= 2; i++) if (i) { x.moveTo(18, 64 + i * 22); x.lineTo(40, 64 + i * 22); x.moveTo(88, 64 + i * 22); x.lineTo(110, 64 + i * 22); } x.stroke();
}, { transparent: true, opacity: 0.9, depthWrite: false });

// a fighter's single seat. w: half width at the sills, top: height of the bow, post: thickness of the windscreen frame
function buildFighterCockpit(o) {
  const g = new THREE.Group(), s0 = grp(g), W = o.w, T = o.top, west = !!o.west;
  const panelM = smat(o.panel, 0.8), dark = smat(0x1c1d1e, 0.85), frame = smat(o.frame, 0.6), tub = smat(o.tub, 0.85), skin = smat(o.skin, 0.55), ph = o.ph || 0.36;
  const panel = grp(g, 0, -0.35, -0.78); panel.rotation.x = -0.28; const flat = grp(panel);
  part(flat, BOX(W * 1.86, ph, 0.06), panelM);
  if (o.stripe) part(flat, BOX(0.022, ph * 0.5, 0.01), smat(0xf2f2ec, 0.8), 0, -ph * 0.25, 0.034);   // the white line the stick is pushed to in a spin
  gauges(flat, o.dials, o.dr || 0.036);
  for (const [k, x, y, w, h, r] of o.screens || []) ckScreen(panel, k, x, y, w, h, r, dark);
  if (o.lamps) for (let i = 0; i < 6; i++) part(flat, BOX(0.022, 0.014, 0.01), smat([0xc23a26, 0xd8a21e, 0x3f9a4a][i % 3], 0.5), o.lamps[0] + (i % 3) * 0.03, o.lamps[1] - (i > 2 ? 0.022 : 0), 0.034);
  ckLive(g, panel, o.live[0], o.live[1], o.live[2], o.vmax, west, o.live[3]);
  part(s0, BOX(W * 1.9, 0.055, 0.3), smat(o.shield || 0x1c1d1e, 0.95), 0, -0.155, -0.79);
  ckPlate(g, o.name, o.plateX ?? W * 0.58, -0.155, -0.637, west, 0.15);
  for (const s of [-1, 1]) {
    part(s0, BOX(0.18, 0.1, 0.85), panelM, s * (W - 0.1), -0.5, -0.25); part(s0, BOX(0.05, 0.45, 1.3), tub, s * W, -0.4, -0.3);
    for (let i = 0; i < 5; i++) part(s0, BOX(0.09, 0.012, 0.07), dark, s * (W - 0.1), -0.445, -0.55 + i * 0.13);   // switch boxes on the consoles
    barTo(s0, [s * (W - 0.12), -0.14, -0.88], [s * o.bow, T, -0.46], o.post, frame);
    barTo(s0, [s * o.bow, T, -0.46], [s * (o.bow + 0.02), T + 0.07, 0.1], o.rail, frame);
    if (o.heavy) barTo(s0, [s * (W - 0.02), -0.2, -0.62], [s * o.bow, T, -0.44], o.post, frame);   // the second post of a windscreen with flat side panes
    if (o.armour) part(s0, BOX(0.07, 0.16, 1.1), skin, s * W, -0.2, -0.2);                 // the thick edge of a titanium bath
  }
  barTo(s0, [-o.bow, T, -0.46], [o.bow, T, -0.46], o.post, frame);
  if (o.arch) barTo(s0, [-o.bow - 0.02, T + 0.07, 0], [o.bow + 0.02, T + 0.07, 0], o.rail, frame);
  for (const x of o.mirrors || []) { part(s0, BOX(0.11, 0.05, 0.03), dark, x, T - 0.045, -0.44); part(s0, BOX(0.095, 0.036, 0.004), smat(0x9fb4bd, 0.15), x, T - 0.045, -0.423); }
  // the stick, the throttles on the left, pedals
  barTo(s0, [0, -0.88, -0.35], [0, -0.47, -0.32], 0.035, dark); part(s0, BOX(0.055, 0.12, 0.055), o.grip ? smat(o.grip, 0.7) : dark, 0, -0.42, -0.32); part(s0, BOX(0.02, 0.02, 0.012), smat(0xc23a26, 0.5), 0.012, -0.365, -0.296);
  for (let i = 0; i < o.thr; i++) { const x = -(W - 0.1) - 0.03 * (o.thr - 1) + i * 0.06; barTo(s0, [x, -0.46, -0.3], [x, -0.36, -0.36], 0.016, frame); part(s0, BOX(0.045, 0.05, 0.09), dark, x, -0.34, -0.37); }
  if (o.sweep) { barTo(s0, [-(W - 0.02), -0.45, -0.1], [-(W - 0.03), -0.33, -0.16], 0.014, frame); part(s0, BOX(0.04, 0.04, 0.04), smat(0xd8b21e, 0.6), -(W - 0.03), -0.32, -0.165); }   // the wing sweep lever
  // sights: a glass plate with the green picture, a gyro sight on its box, or the picture right on the windscreen
  if (o.sight === 'wide') ckPlane(g, 0.24, 0.24, ckSight('hud'), 0, 0.0, -0.72);
  else {
    const gy = o.sight === 'gyro'; ckPlane(g, 0.16, 0.16, ckSight(gy ? 'gyro' : 'hud'), 0, -0.01, -0.6);
    part(s0, BOX(gy ? 0.13 : 0.12, gy ? 0.07 : 0.05, 0.12), dark, 0, -0.125, -0.64);
    if (gy) tubeZ(s0, 0.035, 0.03, frame, 0, -0.115, -0.57, 14); else for (const s of [-1, 1]) barTo(s0, [s * 0.085, -0.11, -0.61], [s * 0.085, 0.07, -0.6], 0.007, dark);
    if (o.camera) part(s0, BOX(0.045, 0.075, 0.09), dark, 0.115, -0.07, -0.64);   // the gun camera beside the sight
  }
  if (o.hood) { const h = new THREE.Mesh(new THREE.CylinderGeometry(o.hood[2] * 1.25, o.hood[2], 0.1, 20, 1, true), smat(0x101111, 0.95)); h.material.side = THREE.DoubleSide; h.position.set(o.hood[0], o.hood[1], 0.09); h.rotation.x = Math.PI / 2; panel.add(h); }   // the rubber hood of the radar scope
  // behind the pilot
  cockSeat(g, 0, 0.3, west, true);
  part(s0, BOX(W * 2.04, 1.15, 0.06), dark, 0, -0.42, 0.62);
  const L = o.two ? 1.9 : 0.85;
  for (const s of [-1, 1]) {
    part(s0, BOX(0.05, 0.45, L), tub, s * W, -0.4, 0.35 + L / 2); barTo(s0, [s * (o.bow + 0.02), T + 0.07, 0.1], [s * (o.bow - 0.02), o.bubble || o.two ? T + 0.05 : 0.12, L], o.rail, frame);
    part(s0, BOX(0.24, 0.07, 2.6), skin, s * (W - 0.12), -0.2, L + 1.2);
  }
  barTo(s0, [-o.bow, o.bubble || o.two ? T + 0.05 : 0.12, L], [o.bow, o.bubble || o.two ? T + 0.05 : 0.12, L], o.rail, frame);
  if (o.two) { cockSeat(g, 0, 1.55, west, true); part(s0, BOX(W * 1.7, 0.3, 0.1), dark, 0, -0.32, 0.8); const m = part(g, new THREE.SphereGeometry(0.13, 14, 10), smat(0xd8d8d0, 0.4), 0, 0.06, 1.42); m.scale.y = 1.15; part(g, BOX(0.17, 0.08, 0.06), dark, 0, 0.06, 1.31); part(g, BOX(0.4, 0.5, 0.22), smat(0x5b6242, 0.95), 0, -0.35, 1.42); }   // the man in the rear seat
  if (!o.bubble) { part(s0, BOX(0.42, 0.3, 2.6), skin, 0, -0.02, L + 1.3); } else part(s0, BOX(0.36, 0.1, 2.6), skin, 0, -0.14, L + 1.3);
  ckWell(g, -W, W, T, -0.95, -1.0, dark);
  bake(s0); bake(flat); return g;
}
// two pilots side by side under a glazed nose: the bombers. The eye is in the left seat
function buildBomberCockpit(o) {
  const g = new THREE.Group(), s0 = grp(g), west = !!o.west, HW = o.w / 2, XC = HW - 0.55, T = o.top, B = -0.27;
  const panelM = smat(o.panel, 0.8), dark = smat(0x1c1d1e, 0.85), frame = smat(o.frame, 0.6), wall = smat(o.wall, 0.85), tub = smat(o.tub, 0.85);
  const panel = grp(g, XC, -0.43, -0.85); panel.rotation.x = -0.25; const flat = grp(panel);
  part(flat, BOX(o.w - 0.2, 0.4, 0.06), panelM);
  gauges(flat, o.dials(XC), o.dr || 0.03);
  for (const sx of [-XC, XC]) for (const [k, x, y, w, h, r] of o.screens || []) ckScreen(panel, k, sx + x, y, w, h, r, dark);
  for (const [k, x, y, w, h, r] of o.mid || []) ckScreen(panel, k, x, y, w, h, r, dark);
  ckLive(g, panel, -XC + o.live[0], o.live[1], o.live[2], o.vmax, west, o.live[3]);
  part(s0, BOX(o.w - 0.12, 0.06, 0.3), dark, XC, -0.215, -0.87); ckPlate(g, o.name, 0.3, -0.215, -0.717, west, 0.2);
  part(s0, BOX(o.w, 0.04, 2.6), tub, XC, -1.05, 0.2);
  part(s0, BOX(o.ped || 0.36, 0.42, 0.95), panelM, XC, -0.84, -0.35);
  for (let i = 0; i < o.thr; i++) { const x = XC + (i - (o.thr - 1) / 2) * (o.thr > 4 ? 0.04 : 0.065); barTo(s0, [x, -0.64, -0.42], [x, -0.46, -0.5], 0.012, dark); part(s0, BOX(o.thr > 4 ? 0.03 : 0.045, 0.035, 0.035), smat(o.knob || 0xa8a8a0, 0.5), x, -0.45, -0.505); }
  if (o.sweep) { barTo(s0, [XC + 0.15, -0.64, -0.2], [XC + 0.15, -0.5, -0.26], 0.014, dark); part(s0, BOX(0.045, 0.045, 0.045), smat(0xd8b21e, 0.6), XC + 0.15, -0.49, -0.265); }
  for (const s of [-1, 1]) {
    const x = XC + s * HW, xf = XC + s * (HW - 0.12);
    part(s0, BOX(0.06, 0.66, 2.4), wall, x, -0.72, 0.1); part(s0, BOX(0.2, 0.1, 1.1), panelM, x - s * 0.12, -0.52, -0.1);
    barTo(s0, [xf, B, -1.04], [x, -0.4, -0.75], o.post, frame); barTo(s0, [x, -0.4, -0.75], [x, -0.4, 1.2], o.post, frame);
    barTo(s0, [xf, B, -1.04], [XC + s * (HW - 0.08), T, -0.6], o.post, frame); barTo(s0, [x, T, -0.6], [x, T + 0.02, 1.2], o.post, frame);
    for (const z of o.posts) barTo(s0, [x, -0.4, z], [x, T, z], o.post, frame);
    if (o.blind) part(s0, BOX(0.05, T + 0.42, 1.2 - o.blind), wall, x, (T - 0.4) / 2, (1.2 + o.blind) / 2);   // a solid wall behind the last window
    paneGlass(g, 1.2, T + 0.4, x, (T - 0.4) / 2, -0.1, Math.PI / 2);
  }
  for (let i = 1; i < o.panes; i++) { const k = i / o.panes, mid = i * 2 === o.panes; barTo(s0, [XC - HW + 0.12 + (o.w - 0.24) * k, B, -1.04], [XC - HW + 0.08 + (o.w - 0.16) * k, T, -0.6], mid && o.midPost || o.post, frame); }
  barTo(s0, [XC - HW + 0.12, B, -1.04], [XC + HW - 0.12, B, -1.04], o.post, frame); barTo(s0, [XC - HW, T, -0.6], [XC + HW, T, -0.6], o.post * 1.2, frame);
  paneGlass(g, o.w - 0.25, 0.8, XC, (T + B) / 2, -0.82, 0, 0.6);
  // the roof: solid, or with eyebrow windows over each pilot; hatches of the ejection seats
  if (o.brow) { part(s0, BOX(o.w, 0.05, 1.45), wall, XC, T + 0.03, 0.5); part(s0, BOX(0.4, 0.05, 0.4), wall, XC, T + 0.03, -0.42); for (const s of [-1, 1]) { part(s0, BOX(0.16, 0.05, 0.4), wall, XC + s * (HW - 0.08), T + 0.03, -0.42); } }
  else part(s0, BOX(o.w, 0.05, 1.85), wall, XC, T + 0.03, 0.3);
  if (o.over) { part(s0, BOX(0.5, 0.07, 0.8), panelM, XC, T - 0.02, 0.05); for (let i = 0; i < 12; i++) part(s0, BOX(0.03, 0.02, 0.03), i % 5 ? dark : smat(0xc23a26, 0.5), XC - 0.18 + (i % 4) * 0.12, T - 0.065, -0.2 + (i >> 2) * 0.2); }
  for (const x of [0, XC * 2]) {
    for (const z of o.hatch ? [-0.12, 0.62] : []) barTo(s0, [x - 0.36, T - 0.005, z], [x + 0.36, T - 0.005, z], 0.03, frame);
    if (o.fan) { const f = grp(g, x + (x ? 0.42 : -0.38), T - 0.07, -0.6); f.scale.setScalar(0.6); part(f, CYL(0.03, 0.03, 0.05, 12), dark, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) part(f, BOX(0.025, 0.09, 0.006), smat(0x23382c, 0.9), Math.sin(i * Math.PI / 2) * 0.05, Math.cos(i * Math.PI / 2) * 0.05, 0.03, 0, 0.4, -i * Math.PI / 2); barTo(f, [0, 0, 0], [0, 0.13, -0.02], 0.014, dark); }   // the rubber fan of a Soviet crew cabin
    cockSeat(g, x, 0.3, west, true);
    if (o.ctl === 'stick') { barTo(s0, [x, -1.0, -0.42], [x, -0.52, -0.4], 0.035, dark); part(s0, BOX(0.055, 0.13, 0.055), dark, x, -0.46, -0.4); part(s0, BOX(0.02, 0.02, 0.012), smat(0xc23a26, 0.5), x, -0.405, -0.375); }
    else {
      barTo(s0, [x, -1.0, -0.78], [x, -0.52, -0.62], 0.04, dark); const y = grp(s0, x, -0.5, -0.6); y.rotation.x = -0.3;
      part(y, BOX(0.3, 0.045, 0.04), dark); part(y, BOX(0.08, 0.07, 0.05), dark);
      for (const s of [-1, 1]) { part(y, BOX(0.04, 0.15, 0.05), dark, s * 0.16, 0.06, 0, 0, 0, s * (o.ctl === 'horn' ? -0.35 : 0)); if (o.ctl === 'horn') part(y, BOX(0.06, 0.035, 0.05), dark, s * 0.12, 0.135, 0); }
    }
    for (const s of [-1, 1]) part(s0, BOX(0.1, 0.03, 0.22), dark, x + s * 0.15, -0.98, -0.95);
  }
  // the bulkhead with the way back to the navigators
  for (const s of [-1, 1]) part(s0, BOX(HW - 0.32, 1.6, 0.06), wall, XC + s * (HW + 0.32) / 2, -0.25, 1.2);
  part(s0, BOX(0.7, 1.6, 0.06), smat(0x161714, 1), XC, -0.25, 1.9); for (const s of [-1, 1]) part(s0, BOX(0.05, 1.6, 0.7), smat(0x2a2c28, 0.95), XC + s * 0.33, -0.25, 1.55);
  ckWell(g, XC - HW, XC + HW, T, -1.06, -1.12, dark);
  bake(s0); bake(flat); return g;
}

const CK_TEAL = 0x3f7a76, CK_VM = t => VSPEC[t].vmax || VSPEC[t].maxV * 1.1;
const CK_FIGHTERS = {
  // the first jets: a black panel, a gyro sight, thin frames round a bubble
  mig15: { name: 'МиГ-15', w: 0.42, top: 0.25, bow: 0.2, post: 0.03, rail: 0.022, panel: 0x26282a, tub: 0x77837a, frame: 0x9aa09c, skin: 0xb4b9bb, stripe: true, bubble: true, thr: 1, sight: 'gyro', camera: true, live: [0, 0.05, 0.05], dials: [...ckGrid(-0.31, 0.1, 2, 3, 0.09, 0.095), ...ckGrid(0.22, 0.1, 2, 3, 0.09, 0.095), [-0.09, -0.1], [0.09, -0.1]] },
  f86: { west: true, name: 'F-86 SABRE', w: 0.45, top: 0.3, bow: 0.25, post: 0.022, rail: 0.018, panel: 0x1d1f20, tub: 0x5c6b4c, frame: 0xb9bec1, skin: 0xb9bec1, bubble: true, thr: 1, sight: 'gyro', grip: 0x111111, shield: 0x2b3022, live: [-0.08, 0.05, 0.052], dials: [...ckGrid(0.17, 0.1, 3, 3, 0.085, 0.095), [-0.32, 0.1], [-0.32, -0.03], [-0.25, -0.12], [-0.12, -0.11], [0.0, -0.11]] },
  // turquoise panels; the MiG-21 is the narrowest, its radar scope sits high under a rubber hood
  mig21: { name: 'МиГ-21', w: 0.4, top: 0.2, bow: 0.19, post: 0.045, rail: 0.03, heavy: true, panel: CK_TEAL, tub: 0x4f7f7a, frame: 0x7c8784, skin: 0x9aa39c, stripe: true, thr: 1, mirrors: [0], sight: 'gyro', screens: [['radar', 0.13, 0.075, 0.12, 0.12, true]], hood: [0.13, 0.075, 0.07], live: [-0.13, 0.04, 0.045, 2.1], lamps: [0.24, 0.13], dials: [[0.29, 0.06], [0.29, -0.03], [0.29, -0.12], [0.2, -0.05], [0.2, -0.13], [-0.31, -0.08], [-0.22, -0.08], [-0.12, -0.1], [0.08, -0.1]] },
  mig23: { name: 'МиГ-23', w: 0.45, top: 0.22, bow: 0.23, post: 0.04, rail: 0.032, arch: true, panel: 0x4a8a86, tub: 0x5b8a84, frame: 0x6b7470, skin: 0xa39a7c, stripe: true, thr: 1, sweep: true, mirrors: [-0.16, 0, 0.16], sight: 'hud', live: [-0.02, 0.04, 0.055, 2.2], lamps: [-0.36, 0.14], dials: [...ckGrid(0.23, 0.1, 2, 3, 0.09, 0.095), [-0.34, 0.06], [-0.34, -0.04], [-0.25, -0.1], [-0.15, -0.1], [0.12, -0.1], [-0.34, -0.13]] },
  // the MiG-25: wide, grey-blue, a big scope in the middle, two throttles, a thick bow over the head
  mig25: { name: 'МиГ-25', w: 0.54, top: 0.19, bow: 0.26, post: 0.06, rail: 0.05, arch: true, heavy: true, ph: 0.4, panel: 0x6d8794, tub: 0x5f7682, frame: 0x565d60, skin: 0x8d9496, stripe: true, thr: 2, sight: 'hud', screens: [['radar', 0.27, 0.05, 0.17, 0.17, true]], hood: [0.27, 0.05, 0.1], live: [-0.12, 0.04, 0.06, 2.2], lamps: [-0.46, 0.16], dials: [...ckGrid(-0.44, 0.08, 1, 3, 0.09, 0.095), [0.43, 0.12], [0.43, 0.03], [0.43, -0.07], [0.32, -0.12], [0.22, -0.12], [0.06, -0.12], [-0.06, -0.12], [-0.18, -0.12], [-0.3, -0.12]] },
  // the Su-25: a low seat in a titanium bath, thick armoured glass
  su25: { name: 'Су-25', w: 0.48, top: 0.17, bow: 0.2, post: 0.075, rail: 0.045, arch: true, armour: true, panel: 0x3f8a80, tub: 0x4a7d74, frame: 0x5d6656, skin: 0x7b8064, stripe: true, thr: 2, mirrors: [-0.13, 0.13], sight: 'hud', camera: true, live: [-0.04, 0.04, 0.055, 2.15], lamps: [0.31, 0.14], screens: [['tv', 0.31, 0.0, 0.13, 0.1, false]], dials: [[-0.38, 0.09], [-0.38, 0], [-0.38, -0.1], [-0.27, -0.1], [-0.17, -0.1], [0.12, -0.1], [0.24, -0.12], [0.33, -0.12]] },
  // the Phantom: black and crowded, a round scope at the top of the panel, the second man behind
  f4: { west: true, name: 'F-4 PHANTOM II', w: 0.48, top: 0.24, bow: 0.22, post: 0.05, rail: 0.035, arch: true, heavy: true, two: true, ph: 0.4, panel: 0x4c5052, tub: 0x4a4f52, frame: 0x6a7048, skin: 0x6a6b48, thr: 2, mirrors: [-0.17, 0, 0.17], sight: 'gyro', screens: [['radar', 0, 0.115, 0.13, 0.13, true]], live: [0, -0.06, 0.052, 2.2], dials: [...ckGrid(-0.38, 0.14, 2, 1, 0.085, 0.09), ...ckGrid(0.2, 0.14, 3, 1, 0.085, 0.09), ...ckGrid(0.24, 0.045, 2, 3, 0.085, 0.085), [-0.29, 0.04], [-0.38, 0.045], [-0.38, -0.04], [-0.29, -0.05], [-0.38, -0.13], [-0.2, 0.14]] },
  // the Tomcat: two displays one over the other, the sight picture on the windscreen itself, a big bubble
  f14: { west: true, name: 'F-14 TOMCAT', w: 0.52, top: 0.32, bow: 0.3, post: 0.032, rail: 0.028, bubble: true, two: true, ph: 0.46, panel: 0x74797c, tub: 0x5a6064, frame: 0x8d959a, skin: 0x9aa2a8, thr: 2, sweep: true, mirrors: [-0.2, 0, 0.2], sight: 'wide', screens: [['vdi', 0, 0.11, 0.17, 0.15, false], ['hsd', 0, -0.08, 0.17, 0.16, false]], live: [-0.29, 0.06, 0.05, 2.1], dials: [...ckGrid(0.17, 0.15, 1, 3, 0.09, 0.095), [0.27, -0.13], [0.37, -0.13], [-0.4, -0.08], [-0.29, -0.08], [-0.17, -0.1], [-0.4, -0.17], [-0.29, -0.17]] },
};
CK_FIGHTERS.f14.screens.push(['tape', 0.34, 0.06, 0.17, 0.2, false]);
for (const t in CK_FIGHTERS) COCKPITS[t] = () => buildFighterCockpit(Object.assign({ vmax: CK_VM(t) }, CK_FIGHTERS[t]));

const CK_BOMBERS = {
  // the Tu-22M3: yokes, a thick middle post, low glazing, fans, two throttles and the sweep lever
  tu22: { name: 'Ту-22М3', w: 2.0, top: 0.3, panes: 2, post: 0.05, midPost: 0.1, posts: [-0.1], blind: 0.45, panel: 0x4f7f86, tub: 0x44666a, wall: 0x6f8a86, frame: 0x7a8480, thr: 2, sweep: true, ctl: 'horn', hatch: true, over: true, fan: true, live: [0, 0.07, 0.056, 2.2], mid: [['radar', 0.26, 0.08, 0.13, 0.13, true]],
    dials: XC => [...ckGrid(-0.14, 0.13, 4, 4, 0.085, 0.085), ...[-XC, XC].flatMap(x => ckGrid(x - 0.2, -0.08, 5, 1, 0.09, 0.09)), ...ckGrid(XC - 0.2, 0.09, 5, 1, 0.1, 0.09)] },
  // the Tu-160: fighter sticks, a wide clean panel, four throttles
  tu160: { name: 'Ту-160', w: 2.4, top: 0.42, panes: 4, post: 0.035, midPost: 0.045, posts: [-0.15, 0.5], panel: 0x5d6f80, tub: 0x4a5560, wall: 0xa3adb3, frame: 0xd0d4d6, thr: 4, sweep: true, ctl: 'stick', hatch: true, over: true, fan: true, knob: 0x22272b, live: [-0.02, 0.06, 0.062, 2.25], screens: [['map', 0.32, 0.05, 0.16, 0.2, false]], mid: [['tape', 0.02, 0.06, 0.2, 0.22, false]],
    dials: XC => [...[-XC, XC].flatMap(x => ckGrid(x - 0.16, -0.1, 4, 1, 0.09, 0.09)), ...ckGrid(XC - 0.18, 0.08, 4, 1, 0.1, 0.09), ...ckGrid(-0.1, -0.12, 4, 1, 0.08, 0.09)] },
  // the B-52: small panes and eyebrow windows, horned yokes, eight throttles, a wall of engine dials, television screens
  b52: { west: true, name: 'B-52', w: 2.3, top: 0.34, panes: 5, post: 0.055, posts: [-0.25, 0.3], blind: 0.75, brow: true, panel: 0x3b3d3c, tub: 0x3c4038, wall: 0x5d6350, frame: 0x4a5040, thr: 8, ped: 0.46, ctl: 'horn', dr: 0.025, knob: 0xe0dcc8, live: [-0.09, 0.09, 0.05, 2.15], screens: [['tv', 0.2, 0.06, 0.2, 0.19, false]],
    dials: XC => [...ckGrid(-0.21, 0.155, 8, 5, 0.06, 0.068), ...[-XC, XC].flatMap(x => ckGrid(x - 0.27, -0.05, 6, 2, 0.065, 0.08)), ...ckGrid(XC - 0.24, 0.11, 5, 1, 0.07, 0.07)] },
  // the B-1B: sticks, big displays, three clear panes
  b1b: { west: true, name: 'B-1B LANCER', w: 2.1, top: 0.38, panes: 3, post: 0.04, posts: [0.1], blind: 0.7, panel: 0x7d8184, tub: 0x3f4346, wall: 0x7b8084, frame: 0x44484b, thr: 4, sweep: true, ctl: 'stick', hatch: true, over: true, knob: 0x18191a, live: [-0.16, 0.09, 0.045, 2.1], screens: [['vdi', 0.13, 0.05, 0.22, 0.22, false]], mid: [['tape', -0.04, 0.05, 0.22, 0.24, false], ['hsd', 0.17, 0.05, 0.13, 0.15, false]],
    dials: XC => [...[-XC, XC].flatMap(x => ckGrid(x - 0.27, -0.06, 4, 2, 0.08, 0.08)), ...ckGrid(XC - 0.27, 0.09, 3, 1, 0.09, 0.09)] },
};
for (const t in CK_BOMBERS) COCKPITS[t] = () => buildBomberCockpit(Object.assign({ vmax: CK_VM(t) }, CK_BOMBERS[t]));

// helicopters and transports keep their builders: a plate, working instruments and what tells the pairs apart
const CK_CREW = {
  an12: { name: 'Ан-12', o: { w: 2.4, panes: 5, posts: [-0.45, 0, 0.45], frame: 0x8a908a, wall: 0x7f9a90, back: 1.4, engineer: true } },
  il76: { name: 'Ил-76', o: { w: 2.8, panes: 3, posts: [-0.15, 0.6], frame: 0xc2c7c6, wall: 0x9fb0b4, back: 1.6, engineer: true }, tape: true },
  c130: { west: true, name: 'C-130 HERCULES', o: { west: true, w: 2.7, panes: 6, posts: [-0.3, 0.15, 0.6], frame: 0x4d5140, wall: 0x6e7466, back: 1.5, engineer: true } },
  c141: { west: true, name: 'C-141 STARLIFTER', o: { west: true, w: 2.5, panes: 4, posts: [0.1], frame: 0x9a9fa2, wall: 0x8b9194, back: 1.5, engineer: true }, tape: true },
  mi8: { name: 'Ми-8', xc: 0.6 }, uh1: { west: true, name: 'UH-1 HUEY', xc: 0.55 }, mi24: { name: 'Ми-24', gun: true }, ah1: { west: true, name: 'AH-1 COBRA', gun: true },
};
for (const t in CK_CREW) {
  const c = CK_CREW[t], old = COCKPITS[t];
  COCKPITS[t] = () => {
    const g = c.o ? buildCrewCockpit(c.o) : old(), west = !!c.west, vm = VSPEC[t].cls === 'heli' ? 97 : CK_VM(t);
    const p = c.gun ? grp(g, 0, -0.4, -0.72) : grp(g, 0, -0.42, -0.85); p.rotation.x = c.gun ? -0.35 : -0.25;
    ckLive(g, p, 0, c.gun ? 0.045 : 0.07, c.gun ? 0.052 : 0.056, vm, west, 2.2, 0.042);
    part(p, BOX(c.gun ? 0.34 : 0.5, 0.115, 0.006), smat(west ? 0x2b2e30 : 0x3f6a68, 0.8), 0, c.gun ? 0.05 : 0.073, 0.036);   // covers the painted dials
    const XC = c.gun ? 0 : c.xc ?? c.o.w / 2 - 0.55, HW = c.gun ? 0.43 : XC + 0.55; ckWell(g, XC - HW, XC + HW, c.gun ? 0.36 : 0.53, -1.07, -1.12, smat(0x1c1d1e, 0.85));
    if (c.tape) { ckScreen(p, 'tape', XC, 0.0, 0.2, 0.22, false, smat(0x1c1d1e, 0.85)); }
    ckPlate(g, c.name, c.gun ? 0.25 : 0.3, -0.22, c.gun ? -0.585 : -0.705, west, c.gun ? 0.16 : 0.2);
    return g;
  };
}

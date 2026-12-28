'use strict';
// ======================= MODELS =======================
// Every vehicle is built from simple solids to the real machine's proportions (nose towards -Z, up +Y),
// then each rigid part is merged per material so a whole tank costs only a few draw calls.
const M = {
  green: new THREE.MeshStandardMaterial({ color: 0xc9c79a, map: tex('green_metal_rust', 0.35), normalMap: tex('green_metal_rust_n', 0.35, false), roughness: 0.78, metalness: 0.35 }),
  greenD: new THREE.MeshStandardMaterial({ color: 0x9c9c74, map: tex('green_metal_rust', 0.35), roughness: 0.85, metalness: 0.3 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x4a4a44, roughness: 0.5, metalness: 0.4 }),
  black: new THREE.MeshStandardMaterial({ color: 0x1a1a18, roughness: 0.9 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x39352e, roughness: 0.95 }),
  track: new THREE.MeshStandardMaterial({ color: 0x6b6250, roughness: 0.85, metalness: 0.15, map: canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#555'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a2a'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 6); }, 1) }),
  glass: new THREE.MeshStandardMaterial({ color: 0x1d2a2c, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.75 }),
  tarp: new THREE.MeshStandardMaterial({ color: 0x77714c, roughness: 0.95 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.8 }),
  bakelite: new THREE.MeshStandardMaterial({ color: 0x7a3417, roughness: 0.6 }),
  under: new THREE.MeshStandardMaterial({ color: 0x8ea3b2, roughness: 0.6, metalness: 0.3 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xa4a9a8, roughness: 0.35, metalness: 0.8 }),
  light: new THREE.MeshStandardMaterial({ color: 0xcfcab6, emissive: 0x1c170a, roughness: 0.2 }),
  burnt: new THREE.MeshStandardMaterial({ color: 0x1f1b18, roughness: 1, metalness: 0.2 }),
  star: new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, map: canvasTex(64, 64, (c) => {
    c.translate(32, 32); c.fillStyle = '#fff'; const S = (r, k) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = k; c.fill(); };
    S(31, '#fff'); S(26, '#c4161c');
  }) }),
};
// aircraft camouflage of the Afghan war: sand, brown and green blotches
M.camo = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.25, map: canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#b8a172'; c.fillRect(0, 0, w, h);
  for (const [col, n] of [['#7b5b3a', 14], ['#5f6a3d', 10]]) for (let i = 0; i < n; i++) {
    c.fillStyle = col; c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += (Math.random() - 0.5) * 140; y += (Math.random() - 0.5) * 140; c.quadraticCurveTo(x + 30, y - 30, x, y); }
    c.closePath(); c.fill();
  }
}, 1) });
M.camo.map.repeat.set(0.12, 0.12);

// ---- building blocks ----
function part(par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; par.add(m); return m;
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const CYL = (rt, rb, h, s = Math.max(rt, rb) > 0.12 ? 22 : 14) => new THREE.CylinderGeometry(rt, rb, h, s);
const grp = (par, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };
// a tube lying along Z
function tubeZ(par, r, len, mat, x, y, z, s = 12, r2 = r) { return part(par, CYL(r2, r, len, s), mat, x, y, z, Math.PI / 2); }
// a tube lying along X (axles, logs)
function tubeX(par, r, len, mat, x, y, z, s = 14) { return part(par, CYL(r, r, len, s), mat, x, y, z, 0, 0, Math.PI / 2); }
// a hull from its side silhouette (z, y pairs), extruded across the width
function profileGeo(pts, width, taper = 0, ty0 = 0, ty1 = 1) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  g.rotateY(-Math.PI / 2); g.translate(width / 2, 0, 0);
  if (taper) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - taper * smooth(ty0, ty1, p.getY(i)))); g.computeVertexNormals(); }
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 0.6);
  return g;
}
// a fuselage: a tube along Z whose half-width, half-height and centre height follow fn(t) from nose (t=0) to tail (t=1)
function loftGeo(z0, L, fn, rad = 18, segs = 36) {
  const g = new THREE.CylinderGeometry(1, 1, L, rad, segs, false); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + L / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), [w, h, yc] = fn((z - z0) / L); p.setXYZ(i, p.getX(i) * w, p.getY(i) * h + yc, z); }
  g.computeVertexNormals(); return g;
}
// a wing or fin from its outline seen from above (x, z pairs), with a thickness
function wingGeo(pts, th) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * 0.4, bevelSize: th * 0.4, bevelSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, th / 2, 0); return g;
}
function finGeo(pts, th) { const g = wingGeo(pts, th); g.rotateZ(Math.PI / 2); return g; }   // outline (y, z) standing up
// merge the plain meshes of each rigid part per material
function bake(g) {
  const kids = [...g.children], by = new Map();
  for (const c of kids) {
    if (c.isMesh && !c.userData.keep) {
      c.updateMatrix(); const geo = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix);
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && c.material.vertexColors)) geo.deleteAttribute(k);
      if (c.material.vertexColors && !geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
      if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(geo); g.remove(c);
    } else if (c.isGroup || (c.isObject3D && !c.isMesh && c.children.length)) bake(c);
  }
  for (const [mat, gs] of by) { const m = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(gs), mat); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
function wheels(par, list, r, w, mat = M.rubber, hub = M.greenD) {
  for (const [x, y, z] of list) {
    tubeX(par, r * 0.97, w, mat, x, y, z, 20); tubeX(par, r * 0.88, w + 0.05, mat, x, y, z, 20); tubeX(par, r * 0.58, w + 0.07, hub, x, y, z, 14); tubeX(par, r * 0.2, w + 0.16, hub, x, y, z, 8);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; tubeX(par, r * 0.055, w + 0.1, M.steel, x, y + Math.cos(a) * r * 0.38, z + Math.sin(a) * r * 0.38, 6); }
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; part(par, BOX(w * 0.44, 0.03, r * 0.15), mat, x + (i % 2 ? 1 : -1) * w * 0.24, y + Math.cos(a) * r * 0.975, z + Math.sin(a) * r * 0.975, a, 0, 0); }   // tread
  }
}
const mark = (par, name, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.name = name; par.add(o); return o; };

// ======================= ARMOUR =======================
function buildT62() {
  const root = new THREE.Group(), hull = grp(root);
  hull.add(new THREE.Mesh(profileGeo([[3.15, 0.45], [3.2, 1.32], [-1.9, 1.4], [-3.3, 0.78], [-3.0, 0.45]], 2.1), M.green));
  part(hull, BOX(3.32, 0.05, 6.1), M.green, 0, 1.33, 0.05);   // fenders
  for (const s of [-1, 1]) {
    const x = s * 1.36;
    part(hull, BOX(0.58, 0.07, 5.8), M.track, x, 0.88, 0);   // upper run of the track
    part(hull, BOX(0.58, 0.07, 4.9), M.track, x, 0.04, 0);
    tubeX(hull, 0.36, 0.58, M.track, x, 0.47, -2.9); tubeX(hull, 0.36, 0.58, M.track, x, 0.47, 2.95);
    for (let i = 0; i < 5; i++) { tubeX(hull, 0.4, 0.5, M.rubber, x, 0.42, -1.9 + i * 0.95, 20); tubeX(hull, 0.335, 0.53, M.greenD, x, 0.42, -1.9 + i * 0.95, 18); tubeX(hull, 0.16, 0.54, M.steel, x, 0.42, -1.9 + i * 0.95, 8); }
  }
  // right fender fuel tanks and left fender stowage boxes
  for (let i = 0; i < 3; i++) part(hull, BOX(0.5, 0.42, 1.15), M.green, 1.42, 1.56, -0.6 + i * 1.25);
  for (let i = 0; i < 2; i++) part(hull, BOX(0.45, 0.35, 0.9), M.greenD, -1.42, 1.52, 0.4 + i * 1.1);
  tubeX(hull, 0.3, 0.9, M.green, -0.6, 1.02, 3.35); tubeX(hull, 0.3, 0.9, M.green, 0.6, 1.02, 3.35);   // drums at the back
  tubeX(hull, 0.11, 3, M.wood, 0, 1.5, 3.05, 8);   // unditching log
  part(hull, BOX(0.5, 0.2, 0.6), M.black, -1.3, 1.42, 2.4);   // exhaust
  part(hull, BOX(0.25, 0.25, 0.1), M.light, -1.2, 1.25, -2.7);
  bake(hull);
  // the cast turret turns on a pivot; the gun lifts on its own
  const turret = grp(root, 0, 1.42, 0.15);
  const dome = new THREE.SphereGeometry(1.15, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1.04, 0.66, 1.22);
  part(turret, dome, M.green, 0, 0, 0);
  part(turret, CYL(0.38, 0.4, 0.22, 16), M.green, 0.45, 0.78, 0.35);   // commander's cupola
  part(turret, CYL(0.33, 0.33, 0.12, 16), M.green, -0.45, 0.72, 0.4);
  tubeZ(turret, 0.028, 1.5, M.steel, -0.45, 1.05, -0.2, 6);   // DShK on the loader's hatch
  part(turret, BOX(0.12, 0.25, 0.3), M.steel, -0.45, 0.92, 0.35);
  tubeZ(turret, 0.17, 0.3, M.steel, 0.58, 0.55, -0.9, 12);   // Luna IR searchlight
  part(turret, BOX(0.9, 0.2, 0.5), M.greenD, 0, 0.35, 1.35);   // stowage bin at the turret rear
  bake(turret);
  const gun = grp(turret, 0, 0.42, -1.12);
  part(gun, BOX(0.62, 0.42, 0.45), M.green, 0, 0, 0.05);
  tubeZ(gun, 0.085, 5.3, M.greenD, 0, 0, -2.7, 14, 0.1);
  tubeZ(gun, 0.15, 0.7, M.greenD, 0, 0, -3.5, 14);   // bore evacuator
  bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0, -5.4);
  return { root, turret, gun, muz, half: V3(1.7, 1.15, 3.35), cy: 1.1, eye: V3(0.45, 2.5, 0.5) };
}
function buildBMP() {
  const root = new THREE.Group(), hull = grp(root);
  hull.add(new THREE.Mesh(profileGeo([[3.35, 0.42], [3.32, 1.78], [-0.7, 1.86], [-2.2, 1.38], [-3.37, 0.78], [-3.05, 0.4]], 2.94, 0.06, 1.2, 1.86), M.green));
  for (const s of [-1, 1]) {
    const x = s * 1.32;
    part(hull, BOX(0.4, 0.06, 5.5), M.track, x, 0.8, 0); part(hull, BOX(0.4, 0.06, 4.9), M.track, x, 0.04, 0);
    tubeX(hull, 0.33, 0.4, M.track, x, 0.45, -2.8); tubeX(hull, 0.33, 0.4, M.track, x, 0.45, 2.85);
    for (let i = 0; i < 6; i++) tubeX(hull, 0.37, 0.4, M.greenD, x, 0.38, -2.15 + i * 0.86, 16);
    for (let i = 0; i < 3; i++) tubeX(hull, 0.1, 0.4, M.steel, x, 0.72, -1.6 + i * 1.5, 8);
    for (let i = 0; i < 3; i++) part(hull, CYL(0.06, 0.06, 0.06, 10), M.black, s * 1.43, 1.45, -0.3 + i * 0.8, 0, 0, Math.PI / 2);   // firing ports
  }
  for (let i = 0; i < 4; i++) part(hull, BOX(0.6, 0.06, 0.75), M.greenD, (i % 2 ? 0.55 : -0.55), 1.88, 0.8 + Math.floor(i / 2) * 1.0);   // roof hatches
  part(hull, BOX(1.2, 1.1, 0.05), M.greenD, -0.62, 1.15, 3.37); part(hull, BOX(1.2, 1.1, 0.05), M.greenD, 0.62, 1.15, 3.37);   // rear doors
  part(hull, BOX(0.2, 0.15, 0.1), M.light, -1.05, 1.2, -2.6); part(hull, BOX(0.2, 0.15, 0.1), M.light, 1.05, 1.2, -2.6);
  bake(hull);
  const turret = grp(root, 0, 1.86, -0.35);
  part(turret, CYL(0.5, 0.82, 0.55, 18), M.green, 0, 0.27, 0);
  part(turret, CYL(0.2, 0.2, 0.15, 10), M.greenD, 0.25, 0.6, 0.15);
  bake(turret);
  const gun = grp(turret, 0, 0.3, -0.55);
  tubeZ(gun, 0.06, 2.1, M.greenD, 0, 0, -1.0, 12, 0.08);
  tubeZ(gun, 0.13, 0.35, M.green, 0, 0, 0, 12);
  part(gun, BOX(0.06, 0.05, 0.9), M.steel, 0, 0.17, -0.4);   // Malyutka launch rail
  tubeZ(gun, 0.065, 0.85, M.green, 0, 0.26, -0.45, 10); part(gun, new THREE.ConeGeometry(0.065, 0.2, 10), M.green, 0, 0.26, -0.97, -Math.PI / 2);
  bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0, -2.1);
  return { root, turret, gun, muz, half: V3(1.5, 1.0, 3.4), cy: 1.0, eye: V3(0, 2.6, 0.4) };
}
function buildBTR() {
  const root = new THREE.Group(), hull = grp(root);
  hull.add(new THREE.Mesh(profileGeo([[3.6, 0.58], [3.75, 1.75], [2.5, 1.98], [-1.6, 1.98], [-2.6, 1.5], [-3.75, 0.98], [-3.25, 0.55]], 2.8, 0.16, 1.3, 1.98), M.green));
  wheels(hull, [-2.55, -1.2, 0.95, 2.35].flatMap(z => [[-1.25, 0.55, z], [1.25, 0.55, z]]), 0.56, 0.36);
  part(hull, BOX(1.6, 0.35, 0.08), M.glass, 0, 1.68, -2.05, 0.95);   // windscreen ports (armour flaps open)
  for (let i = 0; i < 3; i++) part(hull, BOX(0.06, 0.4, 0.5), M.black, 1.25, 1.55, -0.6 + i * 1.3, 0, 0, -0.25);   // side hatches
  part(hull, BOX(0.2, 0.15, 0.1), M.light, -0.95, 1.2, -3.6); part(hull, BOX(0.2, 0.15, 0.1), M.light, 0.95, 1.2, -3.6);
  bake(hull);
  const turret = grp(root, 0, 1.98, -1.05);
  part(turret, CYL(0.42, 0.6, 0.5, 14), M.green, 0, 0.25, 0); bake(turret);
  const gun = grp(turret, 0, 0.28, -0.45);
  tubeZ(gun, 0.045, 2.4, M.greenD, 0, 0, -1.2, 10, 0.06); tubeZ(gun, 0.025, 0.9, M.steel, 0.2, -0.05, -0.45, 6); bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0, -2.4);
  return { root, turret, gun, muz, half: V3(1.45, 1.1, 3.8), cy: 1.1, eye: V3(0, 2.8, 0.5) };
}
function buildZIL(kind = 'cargo') {
  const root = new THREE.Group(), b = grp(root);
  part(b, BOX(2.0, 0.3, 6.6), M.black, 0, 0.95, 0.2);   // frame
  part(b, BOX(1.9, 0.85, 1.45), M.green, 0, 1.55, -2.65);   // bonnet
  part(b, BOX(2.4, 0.35, 0.9), M.green, 0, 1.22, -2.55); part(b, BOX(2.1, 0.25, 0.15), M.steel, 0, 0.95, -3.4);   // wings, bumper
  part(b, BOX(2.4, 1.25, 1.5), M.green, 0, 2.05, -1.35);   // cab
  part(b, BOX(2.1, 0.6, 0.05), M.glass, 0, 2.3, -2.11, -0.12);
  for (const s of [-1, 1]) part(b, BOX(0.05, 0.55, 0.8), M.glass, s * 1.21, 2.3, -1.4);
  part(b, BOX(0.25, 0.2, 0.08), M.light, -0.7, 1.55, -3.39); part(b, BOX(0.25, 0.2, 0.08), M.light, 0.7, 1.55, -3.39);
  if (kind === 'fuel') {
    tubeZ(b, 0.95, 4.1, M.green, 0, 2.05, 1.6, 20); part(b, CYL(0.3, 0.3, 0.2, 12), M.greenD, 0, 3.0, 1.0);
  } else {
    part(b, BOX(2.45, 0.6, 4.1), M.greenD, 0, 1.4, 1.6);   // the bed
    if (kind !== 'open') {   // (open: the supply trucks put their own load there)
    part(b, BOX(2.4, 1.2, 4.0), M.tarp, 0, 2.3, 1.6);
    const roof = new THREE.CylinderGeometry(1.2, 1.2, 4.0, 16, 1, false, -Math.PI / 2, Math.PI); roof.rotateX(-Math.PI / 2); roof.scale(1, 0.3, 1);
    part(b, roof, M.tarp, 0, 2.9, 1.6); }
  }
  wheels(b, [[-1.0, 0.55, -2.45], [1.0, 0.55, -2.45], [-1.0, 0.55, 1.0], [1.0, 0.55, 1.0], [-1.0, 0.55, 2.4], [1.0, 0.55, 2.4]], 0.56, 0.42);
  bake(b);
  return { root, half: V3(1.25, 1.6, 3.5), cy: 1.6, eye: V3(-0.5, 2.6, -1.4) };
}
function buildUAZ() {
  const root = new THREE.Group(), b = grp(root);
  part(b, BOX(1.75, 0.65, 3.9), M.green, 0, 0.95, 0);
  part(b, BOX(1.6, 0.25, 1.2), M.green, 0, 1.36, -1.3);
  part(b, BOX(1.7, 0.75, 2.3), M.tarp, 0, 1.65, 0.55);
  const ws = part(b, BOX(1.6, 0.5, 0.05), M.glass, 0, 1.6, -0.65, -0.1); ws.userData.keep = true;
  part(b, BOX(1.4, 0.12, 0.1), M.steel, 0, 0.75, -1.98);
  wheels(b, [[-0.78, 0.42, -1.25], [0.78, 0.42, -1.25], [-0.78, 0.42, 1.25], [0.78, 0.42, 1.25]], 0.42, 0.28);
  tubeX(b, 0.36, 0.25, M.rubber, 0, 1.2, 2.05, 14);   // spare wheel
  bake(b);
  return { root, ws, half: V3(0.95, 1.0, 2.0), cy: 1.0, eye: V3(-0.4, 1.75, 0.2) };
}

// ======================= AIRCRAFT =======================
function rotorBlades(par, n, R, chord, mat = M.black) {
  const r = grp(par);
  for (let i = 0; i < n; i++) { const b = part(r, BOX(chord, 0.06, R), mat, 0, 0, 0); b.geometry.translate(0, 0, -R / 2); b.rotation.y = i * Math.PI * 2 / n; b.rotation.z = 0.02; }
  part(r, CYL(0.3, 0.35, 0.35, 12), M.steel, 0, 0, 0);
  bake(r);
  // a translucent disc for the blur when it spins fast
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; par.add(disc);
  return { r, disc };
}
function buildMi24() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-9, 13.5, t => {
    const w = t < 0.12 ? lerp(0.25, 0.7, t / 0.12) : t < 0.3 ? lerp(0.7, 0.95, (t - 0.12) / 0.18) : t < 0.8 ? 1.05 : lerp(1.05, 0.5, (t - 0.8) / 0.2);
    const h = t < 0.12 ? lerp(0.35, 0.7, t / 0.12) : t < 0.3 ? lerp(0.7, 1.0, (t - 0.12) / 0.18) : t < 0.8 ? 1.15 : lerp(1.15, 0.55, (t - 0.8) / 0.2);
    const yc = t < 0.3 ? lerp(1.1, 1.65, t / 0.3) : t < 0.8 ? 1.7 : lerp(1.7, 2.0, (t - 0.8) / 0.2);
    return [w, h, yc];
  }), M.camo));
  // stepped tandem cockpits: the gunner in front and low, the pilot behind and higher
  const can = (z, y, sx, sy, sz) => { const g = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(sx, sy, sz); part(b, g, M.glass, 0, y, z); };
  can(-7.1, 1.45, 0.56, 1.1, 1.05); can(-5.5, 2.05, 0.64, 0.98, 1.1);
  b.add(new THREE.Mesh(loftGeo(-4.2, 5.6, t => [lerp(0.55, 0.8, Math.min(1, t * 4)) * (t > 0.85 ? lerp(1, 0.6, (t - 0.85) / 0.15) : 1), lerp(0.25, 0.42, Math.min(1, t * 3)), 2.95]), M.camo));   // engine hump
  for (const s of [-1, 1]) { tubeZ(b, 0.36, 0.9, M.greenD, s * 0.62, 2.95, -4.3, 14); tubeZ(b, 0.25, 0.7, M.black, s * 1.2, 2.7, 1.2, 10); }   // intakes, exhausts
  part(b, new THREE.SphereGeometry(0.3, 12, 8), M.steel, 0, 0.85, -8.4);   // chin gun turret
  tubeZ(b, 0.06, 0.9, M.black, 0, 0.8, -8.9, 8);
  // tail boom and fin with the tail rotor on the left
  b.add(new THREE.Mesh(loftGeo(4, 8, t => [lerp(0.5, 0.22, t), lerp(0.55, 0.25, t), lerp(2.0, 2.45, t)], 12, 8), M.camo));
  part(b, finGeo([[0, 0], [2.2, 0.9], [2.4, 1.9], [0, 1.4]], 0.12), M.camo, 0, 2.2, 10.6);
  part(b, wingGeo([[-1.6, 0], [1.6, 0], [1.4, 0.8], [-1.4, 0.8]], 0.08), M.camo, 0, 2.3, 9.3);
  part(b, BOX(0.03, 0.55, 0.55), M.star, 0.54, 2.15, 5.5, 0, 0, 0); part(b, BOX(0.03, 0.55, 0.55), M.star, -0.54, 2.15, 5.5);
  // stub wings with anhedral, rocket pods and ATGM rails
  for (const s of [-1, 1]) {
    const w = grp(b, s * 0.9, 1.45, -0.6); w.rotation.z = s * -0.2;
    part(w, wingGeo([[0, -0.8], [s * 2.6, -0.6], [s * 2.6, 0.5], [0, 0.8]], 0.12), M.camo, 0, 0, 0);
    for (const k of [1.0, 2.0]) { part(w, BOX(0.1, 0.35, 0.6), M.greenD, s * k, -0.25, 0); tubeZ(w, 0.26, 1.7, M.greenD, s * k, -0.6, -0.1, 14); part(w, new THREE.ConeGeometry(0.26, 0.4, 14), M.greenD, s * k, -0.6, -1.15, -Math.PI / 2); }
    tubeZ(w, 0.08, 1.6, M.green, s * 2.7, -0.15, -0.2, 8); part(w, BOX(0.06, 0.6, 0.3), M.camo, s * 2.7, 0.15, 0.2);
  }
  bake(b);
  const rot = grp(root, 0, 3.55, -1.2); part(rot, CYL(0.2, 0.25, 0.7, 10), M.steel, 0, -0.3, 0); bake(rot);
  const main = rotorBlades(rot, 5, 8.6, 0.58);
  const tail = grp(root, -0.4, 3.1, 11.3); const tb = grp(tail); for (let i = 0; i < 3; i++) { const bl = part(tb, BOX(0.06, 1.95, 0.3), M.black, 0, 0, 0); bl.geometry.translate(0, 0.97, 0); bl.rotation.x = i * Math.PI * 2 / 3; } bake(tb);
  const muz = mark(b, 'muzzle', 0, 0.8, -9.4), podL = mark(b, 'podL', -2.6, 0.9, -1.8), podR = mark(b, 'podR', 2.6, 0.9, -1.8);
  return { root, rotor: main.r, disc: main.disc, tail: tb, muz, podL, podR, half: V3(1.4, 1.4, 9.5), cy: 1.8, eye: V3(0, 2.9, -5.5) };
}
function buildMi8() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-8, 13, t => {
    const w = t < 0.15 ? lerp(0.55, 1.15, Math.sqrt(t / 0.15)) : t < 0.8 ? 1.2 : lerp(1.2, 0.6, (t - 0.8) / 0.2);
    const h = t < 0.15 ? lerp(0.6, 1.3, Math.sqrt(t / 0.15)) : t < 0.8 ? 1.35 : lerp(1.35, 0.7, (t - 0.8) / 0.2);
    return [w, h, t < 0.15 ? lerp(1.4, 1.75, t / 0.15) : t < 0.8 ? 1.75 : lerp(1.75, 2.2, (t - 0.8) / 0.2)];
  }), M.green));
  const g = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(0.95, 0.9, 1.0); g.rotateX(-0.5); part(b, g, M.glass, 0, 2.0, -7.0);
  b.add(new THREE.Mesh(loftGeo(-5, 7, t => [lerp(0.6, 0.85, Math.min(1, t * 4)), lerp(0.3, 0.5, Math.min(1, t * 3)), 3.2]), M.green));
  for (const s of [-1, 1]) { tubeZ(b, 0.45, 3.4, M.green, s * 1.4, 0.95, -1.5, 14); for (let i = 0; i < 5; i++) part(b, CYL(0.17, 0.17, 0.05, 12), M.glass, s * 1.2, 2.0, -4 + i * 1.3, 0, 0, Math.PI / 2); }
  b.add(new THREE.Mesh(loftGeo(5, 8, t => [lerp(0.6, 0.25, t), lerp(0.65, 0.3, t), lerp(2.2, 2.7, t)], 12, 8), M.green));
  part(b, finGeo([[0, 0], [2.0, 0.6], [2.2, 1.5], [0, 1.2]], 0.12), M.green, 0, 2.5, 12.6);
  part(b, BOX(0.03, 0.6, 0.6), M.star, 0.62, 2.3, 7.5); part(b, BOX(0.03, 0.6, 0.6), M.star, -0.62, 2.3, 7.5);
  wheels(b, [[-1.3, 0.35, -4.5], [1.3, 0.35, -4.5], [-1.8, 0.4, 1.2], [1.8, 0.4, 1.2]], 0.35, 0.25, M.rubber, M.steel);
  bake(b);
  const rot = grp(root, 0, 3.9, -0.5); const main = rotorBlades(rot, 5, 10.6, 0.52);
  const tail = grp(root, 0.4, 3.4, 13.3); const tb = grp(tail); for (let i = 0; i < 3; i++) { const bl = part(tb, BOX(0.06, 1.9, 0.28), M.black, 0, 0, 0); bl.geometry.translate(0, 0.95, 0); bl.rotation.x = i * Math.PI * 2 / 3; } bake(tb);
  return { root, rotor: main.r, disc: main.disc, tail: tb, half: V3(1.6, 1.6, 10), cy: 1.9, eye: V3(0, 2.4, -6.5) };
}
function buildSu25() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-8, 15.5, t => {
    const w = t < 0.25 ? lerp(0.12, 0.62, Math.sqrt(t / 0.25)) : t < 0.7 ? 0.65 : lerp(0.65, 0.35, (t - 0.7) / 0.3);
    const h = t < 0.25 ? lerp(0.12, 0.72, Math.sqrt(t / 0.25)) : t < 0.7 ? 0.75 : lerp(0.75, 0.4, (t - 0.7) / 0.3);
    return [w, h, t < 0.25 ? lerp(-0.1, 0.15, t / 0.25) : 0.15];
  }), M.camo));
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.45, 0.55, 1.2); part(b, c, M.glass, 0, 0.75, -3.6);
  for (const s of [-1, 1]) {
    b.add(new THREE.Mesh(loftGeo(-3.2, 8.2, t => [lerp(0.5, 0.55, t), lerp(0.55, 0.5, t), 0.0], 14, 6).translate(s * 1.05, 0, 0), M.camo));   // engine nacelles
    tubeZ(b, 0.42, 0.2, M.black, s * 1.05, 0, -3.25, 14); tubeZ(b, 0.4, 0.3, M.black, s * 1.05, 0, 5.05, 14);
  }
  part(b, wingGeo([[-7.2, -0.2], [-1.2, -1.9], [1.2, -1.9], [7.2, -0.2], [7.2, 1.2], [1.2, 1.7], [-1.2, 1.7], [-7.2, 1.2]], 0.18), M.camo, 0, 0.1, 0.3);
  part(b, wingGeo([[-2.4, 0], [-0.4, -0.9], [0.4, -0.9], [2.4, 0], [2.4, 0.7], [-2.4, 0.7]], 0.1), M.camo, 0, 0.6, 6.2, 0, 0, 0);
  part(b, finGeo([[0, -1.0], [2.6, 0.6], [2.7, 1.4], [0, 1.4]], 0.14), M.camo, 0, 0.6, 5.7);
  part(b, BOX(0.03, 0.55, 0.55), M.star, 0.09, 2.2, 6.6);
  // bombs and rocket pods under the wings
  for (const s of [-1, 1]) for (const k of [2.2, 3.4, 4.6, 5.8]) {
    part(b, BOX(0.08, 0.3, 0.8), M.greenD, s * k, -0.15, 0.2);
    if (k === 3.4) { tubeZ(b, 0.25, 2.2, M.greenD, s * k, -0.5, 0.1, 12); part(b, new THREE.ConeGeometry(0.25, 0.5, 12), M.greenD, s * k, -0.5, -1.2, -Math.PI / 2); }
    else { tubeZ(b, 0.16, 1.6, M.greenD, s * k, -0.45, 0.1, 10); part(b, new THREE.ConeGeometry(0.16, 0.4, 10), M.greenD, s * k, -0.45, -0.9, -Math.PI / 2); }
  }
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0.4, -0.3, -7), half: V3(7.2, 1.0, 7.8), cy: 0.2, eye: V3(0, 1.2, -3.6) };
}
// Tu-22M3: the long-range bomber that carpet-bombed the valleys from high up
M.grey = new THREE.MeshStandardMaterial({ color: 0xb9bdb8, roughness: 0.55, metalness: 0.35 });
function buildTu22() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-21, 41, t => {
    const w = t < 0.18 ? lerp(0.05, 1.25, Math.sqrt(t / 0.18)) : t < 0.8 ? 1.3 : lerp(1.3, 0.8, (t - 0.8) / 0.2);
    const h = t < 0.18 ? lerp(0.05, 1.35, Math.sqrt(t / 0.18)) : t < 0.8 ? 1.4 : lerp(1.4, 0.9, (t - 0.8) / 0.2);
    return [w, h, t < 0.18 ? lerp(-0.3, 0.1, t / 0.18) : 0.1];
  }, 28, 18), M.grey));
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.95, 0.75, 2.6); part(b, c, M.glass, 0, 1.15, -15.5);
  part(b, new THREE.ConeGeometry(0.6, 3.2, 14), M.black, 0, -0.1, -22.4, -Math.PI / 2);   // radome
  for (const s of [-1, 1]) {   // the big side intakes and engines
    b.add(new THREE.Mesh(loftGeo(-11, 28, t => [lerp(0.9, 1.05, t), lerp(1.2, 1.1, t), 0], 14, 6).translate(s * 1.75, -0.2, 0), M.grey));
    tubeZ(b, 0.95, 0.3, M.black, s * 1.75, -0.2, -11.1, 14); tubeZ(b, 0.85, 0.6, M.black, s * 1.75, -0.2, 17.2, 14);
  }
  // the glove and the tail; the outer wings swing (Tu-22M3: 20 to 65 degrees)
  part(b, wingGeo([[-1.5, -9], [1.5, -9], [3.2, -3], [-3.2, -3]], 0.4), M.grey, 0, 0.6, 0);
  part(b, wingGeo([[0, 11.5], [8.2, 17.8], [8.2, 19.2], [0, 17], [-8.2, 19.2], [-8.2, 17.8]], 0.25), M.grey, 0, 1.0, 0);
  part(b, finGeo([[0, -5.5], [7.2, 2.4], [7.4, 4.8], [0, 4.6]], 0.35), M.grey, 0, 1.2, 14.8);
  part(b, BOX(0.05, 1.3, 1.3), M.star, 0.2, 4.8, 18.6); part(b, BOX(0.05, 1.3, 1.3), M.star, -0.2, 4.8, 18.6);
  part(b, BOX(2.2, 0.1, 9), M.black, 0, -1.35, 1.5);   // bomb bay doors
  bake(b);
  const wings = swingWings(root, 3.1, 0.5, -4.2, [[0, 0], [15.5, 3.2], [15.5, 5.0], [0, 6.2]], M.grey);
  return { root, wings, muz: mark(b, 'muzzle', 0, -1.6, 1.5), half: V3(17, 3, 21), cy: 0.5, eye: V3(0, 1.6, -15.5) };
}
function buildMiG21() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-7, 14, t => { const w = t < 0.05 ? lerp(0.5, 0.6, t / 0.05) : t < 0.9 ? 0.66 : lerp(0.66, 0.5, (t - 0.9) / 0.1); return [w, w, 0]; }, 18, 20), M.silver));
  part(b, new THREE.ConeGeometry(0.3, 0.9, 14), M.black, 0, 0, -7.2, -Math.PI / 2);   // intake shock cone
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.42, 0.5, 1.4); part(b, c, M.glass, 0, 0.55, -3.8);
  b.add(new THREE.Mesh(loftGeo(-3, 6, t => [0.3, 0.3, 0.62 - t * 0.1], 10, 4), M.silver));   // spine
  part(b, wingGeo([[0, -1.2], [3.6, 3.8], [3.6, 4.2], [0, 4.2], [-3.6, 4.2], [-3.6, 3.8]], 0.12), M.silver, 0, -0.1, 0);
  part(b, wingGeo([[0, 5.2], [1.7, 6.9], [-1.7, 6.9]], 0.08), M.silver, 0, 0, 0);
  part(b, finGeo([[0, 3.8], [2.6, 5.9], [2.6, 6.6], [0, 6.8]], 0.12), M.silver, 0, 0.5, 0);
  part(b, BOX(0.03, 0.6, 0.6), M.star, 0.08, 1.9, 6.0);
  tubeZ(b, 0.5, 0.4, M.black, 0, 0, 7.05, 14);
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0, -0.6, -6), half: V3(3.6, 1, 7.2), cy: 0, eye: V3(0, 1.1, -3.8) };
}
function buildDShK() {
  const root = new THREE.Group(), b = grp(root);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const l = part(b, CYL(0.025, 0.025, 1.3, 6), M.steel, Math.sin(a) * 0.45, 0.5, Math.cos(a) * 0.45); l.rotation.set(Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55); }
  part(b, CYL(0.05, 0.05, 0.4, 8), M.steel, 0, 1.15, 0);
  bake(b);
  const turret = grp(root, 0, 1.35, 0); const gun = grp(turret);
  part(gun, BOX(0.14, 0.18, 0.9), M.steel, 0, 0, 0.15);
  tubeZ(gun, 0.03, 1.1, M.steel, 0, 0.02, -0.75, 8); tubeZ(gun, 0.05, 0.14, M.steel, 0, 0.02, -1.33, 8);
  part(gun, CYL(0.18, 0.18, 0.01, 16), M.steel, 0, 0.25, -0.1, Math.PI / 2);   // AA ring sight
  part(gun, BOX(0.3, 0.12, 0.08), M.black, 0, -0.05, 0.6);   // spade grips
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0.02, -1.4), half: V3(0.6, 0.8, 0.9), cy: 0.8, eye: V3(0, 1.55, 1.0) };
}
function buildDepot() { const root = new THREE.Group(); return { root, half: V3(2.8, 0.7, 2), cy: 0.6 }; }
// ZU-23-2: the twin 23 mm anti-aircraft gun on its two-wheel carriage
function buildZU23() {
  const root = new THREE.Group(), b = grp(root);
  part(b, BOX(2.2, 0.25, 1.6), M.greenD, 0, 0.45, 0);
  for (const s of [-1, 1]) { tubeX(b, 0.38, 0.22, M.rubber, s * 1.1, 0.38, 0.2, 14); part(b, BOX(0.12, 0.08, 1.9), M.greenD, s * 0.9, 0.3, 0, 0, s * 0.6); }
  part(b, CYL(0.55, 0.6, 0.25, 16), M.green, 0, 0.7, 0);
  bake(b);
  const turret = grp(root, 0, 0.85, 0);
  part(turret, BOX(1.1, 0.5, 0.9), M.green, 0, 0.25, 0.1);
  for (const s of [-1, 1]) part(turret, BOX(0.35, 0.3, 0.4), M.greenD, s * 0.75, 0.3, 0.35);   // ammo boxes
  part(turret, BOX(0.5, 0.06, 0.4), M.black, 0, 0.35, 0.75);   // seat
  bake(turret);
  const gun = grp(turret, 0, 0.6, -0.1);
  for (const s of [-1, 1]) { part(gun, BOX(0.18, 0.22, 1), M.greenD, s * 0.22, 0, 0.1); tubeZ(gun, 0.03, 2.2, M.steel, s * 0.22, 0.02, -1.5, 8); tubeZ(gun, 0.05, 0.25, M.steel, s * 0.22, 0.02, -2.6, 8); }
  part(gun, CYL(0.2, 0.2, 0.01, 16), M.steel, 0, 0.3, 0.2, Math.PI / 2);
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0.22, 0.02, -2.75), half: V3(1.2, 0.9, 1.4), cy: 0.8, eye: V3(0, 1.8, 0.9) };
}

// ======================= SOLDIERS =======================
const SOLD = {
  sov: { body: 0xb3a57a, pants: 0xa8996e, hat: 0x9d9168, skin: 0xd9a988, gear: 0x5f5a3c },
  muj: [{ body: 0xbab2a0, pants: 0xb0a790 }, { body: 0x6f6252, pants: 0x6a5c4c }, { body: 0x8e8a7c, pants: 0x8a8576 }, { body: 0x4e4f47, pants: 0x55564c }],
};
const matCache = new Map();
const smat = (c, r = 0.9) => { const k = c + '|' + r; if (!matCache.has(k)) matCache.set(k, linMat(new THREE.MeshStandardMaterial({ color: c, roughness: r }))); return matCache.get(k); };
// plain hex colours are sRGB: convert untextured materials to linear once, or they look washed out
function linMat(m) { if (m && m.color && !m.map && !m.isShaderMaterial && !m.userData.lin) { m.color.convertSRGBToLinear(); m.userData.lin = true; } return m; }
function gunModel(par, kind) {
  const g = grp(par), S = smat(0x262624, 0.45), D = smat(0x1a1a1a, 0.6), W = smat(kind === 'ak74' ? 0x7a3417 : 0x6b4526, 0.55), G = smat(0x434b34, 0.6);
  const b = (m, w, h, d, x, y, z, rx = 0) => part(g, BOX(w, h, d), m, x, y, z, rx), t = (m, r, l, x, y, z, r2) => tubeZ(g, r, l, m, x, y, z, 8, r2);
  const grip = (m, z) => b(m, 0.034, 0.11, 0.05, 0, -0.09, z, -0.3), sight = (z, y = 0.06) => { b(D, 0.01, 0.055, 0.012, 0, y, z); b(D, 0.03, 0.02, 0.03, 0, y - 0.02, z); };
  if (kind === 'rpg') {
    t(G, 0.04, 0.95, 0, 0, 0); t(W, 0.056, 0.36, 0, 0, 0.02); t(D, 0.05, 0.14, 0, 0, 0.5, 0.038); t(D, 0.045, 0.04, 0, 0, -0.46); grip(W, -0.12); grip(D, 0.12); b(D, 0.03, 0.09, 0.14, -0.07, 0.08, -0.08); t(D, 0.018, 0.16, -0.07, 0.11, -0.08); sight(-0.3, 0.08);
    t(G, 0.022, 0.22, 0, 0, -0.56); part(g, new THREE.ConeGeometry(0.058, 0.12, 10), G, 0, 0, -0.64, Math.PI / 2); part(g, new THREE.ConeGeometry(0.058, 0.26, 10), G, 0, 0, -0.83, -Math.PI / 2); t(D, 0.01, 0.06, 0, 0, -0.97);
  } else if (kind === 'cg') {
    t(G, 0.06, 1.1, 0, 0, -0.05); t(D, 0.09, 0.18, 0, 0, 0.52, 0.06); t(D, 0.066, 0.05, 0, 0, -0.58); for (const z of [-0.35, 0.25]) t(D, 0.064, 0.03, 0, 0, z); grip(D, -0.05); grip(D, -0.26); b(D, 0.05, 0.05, 0.16, 0, -0.07, 0.18); t(D, 0.02, 0.2, -0.085, 0.05, -0.1); b(D, 0.04, 0.03, 0.05, -0.06, 0.03, -0.1);
  } else if (kind === 'm60' || kind === 'pkm') {
    const w = kind === 'pkm';
    b(S, 0.07, 0.1, 0.44, 0, 0, 0.04); b(D, 0.072, 0.03, 0.34, 0, 0.06, 0.02); t(S, 0.018, 0.7, 0, 0.025, -0.52); t(S, 0.011, 0.42, 0, w ? -0.03 : -0.02, -0.38); t(D, 0.026, 0.09, 0, 0.025, -0.88); b(w ? S : D, w ? 0.05 : 0.07, 0.06, 0.2, 0, -0.005, -0.28);
    if (w) { b(W, 0.04, 0.035, 0.26, 0, 0.02, 0.4); b(W, 0.04, 0.03, 0.24, 0, -0.07, 0.4); b(W, 0.042, 0.13, 0.05, 0, -0.025, 0.52); } else b(D, 0.05, 0.1, 0.3, 0, -0.015, 0.41);
    grip(w ? W : D, 0.17); b(w ? G : smat(0x5a5f3e, 0.7), 0.1, 0.13, 0.17, -0.03, -0.12, -0.03); b(D, 0.012, 0.012, 0.15, 0, 0.11, -0.12); sight(-0.82, 0.07);
    for (const s of [-1, 1]) t(D, 0.007, 0.3, s * 0.022, -0.02, -0.66);
    for (let i = 0; i < 4; i++) b(M.brassS || (M.brassS = smat(0xa8842f, 0.35)), 0.05, 0.012, 0.012, -0.05, -0.035 + i * 0.022, -0.05);
  } else if (kind === 'm16') {
    b(S, 0.045, 0.075, 0.24, 0, 0, 0.03); b(S, 0.04, 0.05, 0.1, 0, -0.045, -0.02); t(D, 0.011, 0.5, 0, 0.018, -0.5); t(D, 0.017, 0.05, 0, 0.018, -0.75); t(D, 0.032, 0.3, 0, 0.012, -0.25); for (let i = 0; i < 5; i++) t(S, 0.034, 0.012, 0, 0.012, -0.36 + i * 0.055);
    b(D, 0.018, 0.02, 0.17, 0, 0.09, 0.03); for (const z of [-0.045, 0.1]) b(D, 0.018, 0.045, 0.025, 0, 0.06, z); b(D, 0.014, 0.075, 0.03, 0, 0.06, -0.42, 0.2);
    b(D, 0.036, 0.06, 0.26, 0, 0.005, 0.28); b(D, 0.038, 0.11, 0.06, 0, -0.02, 0.4); grip(D, 0.12); b(S, 0.026, 0.12, 0.062, 0, -0.12, -0.03, 0.08); b(S, 0.026, 0.07, 0.06, 0, -0.2, -0.045, 0.28);
  } else if (kind === 'svd') {
    b(S, 0.045, 0.07, 0.34, 0, 0, 0); b(D, 0.047, 0.02, 0.3, 0, 0.042, 0.01); t(D, 0.011, 0.62, 0, 0.018, -0.55); t(D, 0.018, 0.09, 0, 0.018, -0.84); b(W, 0.048, 0.055, 0.28, 0, 0.012, -0.29); for (let i = 0; i < 3; i++) b(D, 0.05, 0.02, 0.04, 0, 0.018, -0.38 + i * 0.09);
    b(W, 0.036, 0.035, 0.3, 0, 0.0, 0.33); b(W, 0.036, 0.03, 0.24, 0, -0.085, 0.33, -0.12); b(W, 0.038, 0.14, 0.05, 0, -0.04, 0.47); b(W, 0.036, 0.1, 0.045, 0, -0.07, 0.2, -0.3); b(S, 0.03, 0.09, 0.09, 0, -0.075, -0.05); t(D, 0.019, 0.2, 0, 0.1, 0.02); t(D, 0.027, 0.06, 0, 0.1, -0.1); t(D, 0.024, 0.04, 0, 0.1, 0.13); b(D, 0.02, 0.05, 0.06, 0, 0.06, 0.03); sight(-0.75);
  } else {
    b(S, 0.046, 0.065, 0.26, 0, 0, 0.03); b(D, 0.044, 0.024, 0.22, 0, 0.042, 0.04); t(D, 0.011, 0.46, 0, 0.008, -0.38); t(D, 0.019, 0.08, 0, 0.008, -0.64); b(W, 0.046, 0.045, 0.19, 0, -0.002, -0.2); t(W, 0.017, 0.17, 0, 0.042, -0.2); t(D, 0.012, 0.1, 0, 0.04, -0.33); b(D, 0.025, 0.05, 0.03, 0, 0.025, -0.38); sight(-0.52); b(D, 0.022, 0.022, 0.05, 0, 0.055, -0.09);
    b(W, 0.036, 0.075, 0.24, 0, -0.018, 0.28); b(W, 0.037, 0.115, 0.05, 0, -0.03, 0.41); grip(W, 0.13); for (const [y, z, a] of [[-0.075, -0.06, 0.12], [-0.135, -0.075, 0.32], [-0.19, -0.1, 0.55]]) b(W, 0.028, 0.075, 0.066, 0, y, z, a); b(D, 0.03, 0.012, 0.03, 0.03, 0.02, 0.05);
  }
  bake(g); return g;
}
// ---- camouflage: a pattern for the clothes, and how well it hides on each kind of ground ----
const CAMO = {
  afganka: { side: 'sov', name: { ru: '«Афганка» (хаки)', uk: '«Афганка» (хакі)' }, base: '#b3a57a', spots: ['#a19468'], match: { mountain: 0.7, desert: 0.8, green: 0.45, snow: 0.4 } },
  butan: { side: 'sov', name: { ru: '«Бутан»', uk: '«Бутан»' }, base: '#7f7b50', spots: ['#4c4a2c', '#a39a68'], match: { mountain: 0.6, desert: 0.4, green: 0.9, snow: 0.3 } },
  kzs: { side: 'sov', name: { ru: 'КЗС «листва»', uk: 'КЗС «листя»' }, base: '#6f7a4a', spots: ['#3e4628', '#8f955f'], leaf: 1, match: { mountain: 0.5, desert: 0.3, green: 0.95, snow: 0.25 } },
  sand: { side: 'any', name: { ru: 'Пустынный', uk: 'Пустельний' }, base: '#c9b48a', spots: ['#a8895c', '#e0d0a8'], match: { mountain: 0.65, desert: 0.95, green: 0.3, snow: 0.45 } },
  gorka: { side: 'sov', name: { ru: '«Горка» (горный)', uk: '«Гірка» (гірський)' }, base: '#8a8270', spots: ['#5e584c', '#a39c8a'], match: { mountain: 0.95, desert: 0.6, green: 0.5, snow: 0.6 } },
  grassg: { side: 'any', ghillie: 'grass', name: { ru: 'Маскхалат «Трава» (гилли)', uk: 'Маскхалат «Трава» (гілі)' }, base: '#6e7a3e', spots: ['#4f5a2a', '#8f9450', '#a39a5c'], leaf: 1, match: { mountain: 0.8, desert: 0.55, green: 1, snow: 0.15 } },
  snow: { side: 'any', name: { ru: 'Зимний маскхалат', uk: 'Зимовий маскхалат' }, base: '#dcdcd6', spots: ['#b8bab4'], match: { mountain: 0.3, desert: 0.35, green: 0.1, snow: 0.95 } },
  peran: { side: 'muj', name: { ru: 'Светлый перахан', uk: 'Світлий перахан' }, base: '#bab2a0', spots: [], match: { mountain: 0.65, desert: 0.8, green: 0.4, snow: 0.55 } },
  brown: { side: 'muj', name: { ru: 'Бурая одежда', uk: 'Бурий одяг' }, base: '#6f6252', spots: ['#5d5243'], match: { mountain: 0.8, desert: 0.6, green: 0.5, snow: 0.3 } },
  dark: { side: 'muj', name: { ru: 'Тёмная одежда', uk: 'Темний одяг' }, base: '#4e4f47', spots: [], match: { mountain: 0.6, desert: 0.3, green: 0.7, snow: 0.2 } },
  patu: { side: 'muj', name: { ru: 'Накидка-пату', uk: 'Накидка-пату' }, base: '#8e8a7c', spots: ['#6d6a5e', '#a29d8c'], match: { mountain: 0.85, desert: 0.65, green: 0.45, snow: 0.55 } },
  trophy: { side: 'muj', name: { ru: 'Американский «вудленд»', uk: 'Американський «вудленд»' }, base: '#6b6a48', spots: ['#3b3a2a', '#8a7a52', '#262620'], match: { mountain: 0.55, desert: 0.35, green: 0.9, snow: 0.25 } },
};
const camoCache = {};
function camoCanvas(id) {
  const C = CAMO[id], c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = C.base; x.fillRect(0, 0, 128, 128);
  let s = id.length * 977; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const col of C.spots) for (let i = 0; i < (C.leaf ? 60 : 9); i++) {
    x.fillStyle = col; x.beginPath(); const px = r() * 128, py = r() * 128, rr = C.leaf ? 3 + r() * 4 : 10 + r() * 18;
    x.ellipse(px, py, rr, rr * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); x.fill();
  }
  return c;
}
function camoMat(id) {
  if (camoCache[id]) return camoCache[id];
  const t = new THREE.CanvasTexture(camoCanvas(id)); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return camoCache[id] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
}
const camoMatch = (id, biome) => CAMO[id] ? CAMO[id].match[biome] ?? 0.5 : 0.5;
// the gun model a soldier carries for each weapon
const gunKind = (side, w) => side === 'muj' ? (w === 'rpg' || w === 'stinger' ? 'cg' : w === 'pkm' ? 'm60' : w === 'svd' || w === 'bur' ? 'svd' : 'm16') : w === 'rpg' || w === 'stinger' ? 'rpg' : w === 'pkm' ? 'pkm' : w === 'svd' || w === 'bur' ? 'svd' : 'ak74';
// ---- models for a distance: one mesh per joint, the colours in its vertices, no small parts ----
const LODS = [], FARM = linMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, vertexColors: true })), farCol = new Map(); let lodN = 0;
function farColor(m) {   // the colour of a material, for a camouflage the average of its picture
  let c = farCol.get(m); if (c) return c; c = m.color.clone();
  if (m.map && m.map.image) try {
    const k = document.createElement('canvas'); k.width = k.height = 8; const x = k.getContext('2d'); x.drawImage(m.map.image, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data, q = [0, 0, 0];
    for (let i = 0; i < 256; i++) if (i % 4 < 3) q[i % 4] += d[i] / 255 / 64;
    const v = new THREE.Color(q[0], q[1], q[2]); if (m.map.encoding === THREE.sRGBEncoding) v.convertSRGBToLinear(); c.multiply(v);
  } catch (e) { }
  farCol.set(m, c); return c;
}
function farParts(root) {   // to be called before bake: [group, geometry] of every joint
  const out = [];
  root.traverse(g => {
    const gs = [];
    for (const c of g.children) if (c.isMesh && !Array.isArray(c.material)) {
      const G = c.geometry; if (!G.boundingSphere) G.computeBoundingSphere(); const r = G.boundingSphere.radius;
      if (!g.userData.gun && (r < 0.056 || (G.type === 'SphereGeometry' && r < 0.09))) continue;
      c.updateMatrix(); const q = (G.index ? G.toNonIndexed() : G.clone()).applyMatrix4(c.matrix); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
      const n = q.attributes.position.count, col = new Float32Array(n * 3), v = farColor(c.material); for (let i = 0; i < n; i++) { col[i * 3] = v.r; col[i * 3 + 1] = v.g; col[i * 3 + 2] = v.b; }
      q.setAttribute('color', new THREE.BufferAttribute(col, 3)); gs.push(q);
    }
    if (gs.length) out.push([g, THREE.BufferGeometryUtils.mergeBufferGeometries(gs)]);
  });
  return out;
}
function lodAdd(root, far, dist) {
  const N = [], F = []; root.traverse(o => { if (o.isMesh) N.push(o); });
  for (const [g, geo] of far) { const m = new THREE.Mesh(geo, FARM); m.castShadow = m.receiveShadow = true; m.visible = false; g.add(m); F.push(m); }
  LODS.push({ root, N, F, d2: dist * dist, far: false, miss: 0 });
}
function lodSet(l, far) { if (l.far === far) return; l.far = far; for (const o of l.N) o.visible = !far; for (const o of l.F) o.visible = far; }
function lodStep() {   // every few frames; a scope brings the near model back
  if (lodN++ % 5) return;
  const z = Math.tan(camera.fov * Math.PI / 360) / 0.7, c = camera.position;
  for (let i = LODS.length - 1; i >= 0; i--) {
    const l = LODS[i]; let o = l.root; while (o.parent) o = o.parent;
    if (o !== scene) { if (++l.miss > 60) { lodSet(l, false); LODS.splice(i, 1); } continue; }
    l.miss = 0; const e = l.root.matrixWorld.elements, x = e[12] - c.x, y = e[13] - c.y, w = e[14] - c.z, d = (x * x + y * y + w * w) * z * z;
    lodSet(l, d > l.d2 * (l.far ? 0.85 : 1));
  }
}
function buildSoldier(side, weapon, look = {}) {
  const C = side === 'sov' ? SOLD.sov : Object.assign({ hat: pick([0x6b5f4a, 0x8a7d66, 0x3d3a33, 0xd8d0be]), skin: pick([0xc08d6a, 0xa8775a, 0xb9876a]), gear: 0x4b4636 }, pick(SOLD.muj));
  const cloth = look.camo ? camoMat(look.camo) : smat(C.body), pants = look.camo ? cloth : smat(C.pants);
  const hat = look.hat || (side === 'sov' ? 'panama' : Math.random() < 0.6 ? 'pakol' : 'turban');
  const root = new THREE.Group(), body = grp(root);
  const hip = grp(body, 0, 0.95, 0), legs = [], arms = [];
  const boot = smat(side === 'sov' ? 0x1c1a17 : 0x4a3a2a, 0.6), gear = smat(C.gear), lea = smat(0x3f2c1c, 0.7), skin = smat(C.skin, 0.7), met = smat(0x55564e, 0.5);
  // a limb: a tapered tube, flattened a little front to back
  const limb = (par, r0, r1, len, mat, y, k = 1.1) => { const g = CYL(r0, r1, len, 9); g.scale(1, 1, k); return part(par, g, mat, 0, y, 0); }, ball = (par, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 9, 7); g.scale(sx, sy, sz); return part(par, g, mat, x, y, z); };
  for (const s of [-1, 1]) {
    const th = grp(hip, s * 0.11, 0, 0); ball(th, 0.1, pants, 0, -0.02, 0, 0.95, 1, 1.05); limb(th, 0.098, 0.072, 0.42, pants, -0.22); part(th, BOX(0.035, 0.15, 0.12), pants, s * 0.09, -0.24, 0);   // the thigh and its pocket
    const kn = grp(th, 0, -0.46, 0); ball(kn, 0.074, pants, 0, 0, 0); limb(kn, 0.072, 0.066, 0.2, pants, -0.1); ball(kn, 0.078, pants, 0, -0.21, 0, 1, 0.55, 1.1);   // the trousers bloused over the boot
    limb(kn, 0.062, 0.05, 0.2, boot, -0.31); part(kn, BOX(0.1, 0.07, 0.17), boot, 0, -0.425, -0.02); ball(kn, 0.055, boot, 0, -0.43, -0.125, 0.95, 0.75, 1.15); part(kn, BOX(0.108, 0.025, 0.27), smat(0x12110f), 0, -0.468, -0.045); part(kn, BOX(0.1, 0.03, 0.07), smat(0x12110f), 0, -0.475, 0.055);
    for (let i = 0; i < 4; i++) part(kn, BOX(0.05, 0.008, 0.012), gear, 0, -0.27 - i * 0.035, -0.063);   // laces
    legs.push({ th, kn });
  }
  const torso = grp(hip, 0, 0, 0);
  { const g = CYL(0.2, 0.165, 0.36, 12); g.scale(1, 1, 0.62); part(torso, g, cloth, 0, 0.36, 0); const w = CYL(0.165, 0.18, 0.2, 12); w.scale(1, 1, 0.66); part(torso, w, cloth, 0, 0.09, 0); const sl = CYL(0.085, 0.2, 0.09, 12); sl.scale(1, 1, 0.62); part(torso, sl, cloth, 0, 0.583, 0); }   // chest, waist, shoulders
  { const g = new THREE.TorusGeometry(0.068, 0.02, 5, 12); part(torso, g, cloth, 0, 0.62, 0, Math.PI / 2 - 0.15); }   // collar
  part(torso, BOX(0.012, 0.4, 0.012), gear, 0, 0.34, -0.123); for (const s of [-1, 1]) part(torso, BOX(0.1, 0.085, 0.02), cloth, s * 0.09, 0.45, -0.122);   // the placket and breast pockets
  { const g = CYL(0.186, 0.186, 0.045, 14); g.scale(1, 1, 0.68); part(torso, g, lea, 0, 0.03, 0); part(torso, BOX(0.055, 0.045, 0.014), met, 0, 0.03, -0.13); }   // belt and buckle
  for (const s of [-1, 1]) { part(torso, BOX(0.045, 0.36, 0.014), gear, s * 0.105, 0.37, -0.126); part(torso, BOX(0.045, 0.02, 0.27), gear, s * 0.105, 0.585, 0.0, 0, 0, -s * 0.2); }   // straps over the shoulders
  if (side === 'muj') {
    { const g = CYL(0.17, 0.25, 0.5, 12, 1); g.scale(1, 1, 0.75); part(torso, g, cloth, 0, -0.17, 0); }   // the long shirt to the knees
    const vest = smat(0x2f2c26); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.212, 0.19, 0.42, 7, 1, true, s > 0 ? 0.25 : Math.PI + 0.35, Math.PI - 0.6); g.scale(1, 1, 0.68); part(torso, g, vest, 0, 0.35, 0); part(torso, BOX(0.02, 0.4, 0.02), vest, s * 0.075, 0.35, -0.136); }   // the waistcoat, open in front
    const br = smat(0xa8842f, 0.35); for (let i = 0; i < 9; i++) { const k = i / 8, x = lerp(-0.16, 0.15, k), y = lerp(0.53, 0.12, k), z = -0.137 - 0.02 * Math.sin(k * Math.PI); part(torso, BOX(0.045, 0.05, 0.02), lea, x, y, z, 0, 0, 0.65); part(torso, BOX(0.012, 0.055, 0.014), br, x, y, z - 0.014, 0, 0, 0.65); }   // a bandolier
    { const g = new THREE.TorusGeometry(0.27, 0.045, 6, 14, Math.PI * 1.15); g.scale(0.72, 1, 1); part(torso, g, smat(0x7a6a50), 0.02, 0.33, 0.12, 0, 0.1, 0.5); }   // a rolled blanket across the back
    part(torso, BOX(0.17, 0.16, 0.07), lea, 0.2, -0.05, 0.05); part(torso, BOX(0.175, 0.07, 0.075), gear, 0.2, 0.0, 0.05);   // satchel
  } else {
    for (const x of [-0.125, -0.042, 0.042, 0.125]) { part(torso, BOX(0.074, 0.17, 0.05), gear, x, 0.2, -0.142 + Math.abs(x) * 0.2, 0, -x * 1.6); part(torso, BOX(0.078, 0.05, 0.056), cloth, x, 0.27, -0.143 + Math.abs(x) * 0.2, 0, -x * 1.6); }   // the chest rig, four pouches with flaps
    part(torso, CYL(0.05, 0.05, 0.13, 9), gear, 0.17, -0.03, 0.06); part(torso, CYL(0.02, 0.02, 0.03, 7), met, 0.17, 0.05, 0.06);   // canteen
    part(torso, BOX(0.03, 0.2, 0.035), smat(0x1f1d1a), -0.19, -0.06, 0.02); part(torso, BOX(0.032, 0.08, 0.04), smat(0x6b3a1c), -0.19, 0.07, 0.02);   // bayonet
    part(torso, BOX(0.11, 0.14, 0.03), gear, -0.09, -0.05, 0.14); part(torso, BOX(0.022, 0.2, 0.022), M.wood, -0.09, -0.17, 0.14);   // entrenching tool
  }
  part(torso, BOX(0.27, 0.32, 0.12), gear, 0, 0.33, 0.185); part(torso, BOX(0.275, 0.09, 0.13), cloth, 0, 0.46, 0.187); part(torso, BOX(0.17, 0.14, 0.05), gear, 0, 0.27, 0.265); for (const s of [-1, 1]) { part(torso, BOX(0.055, 0.17, 0.09), gear, s * 0.16, 0.28, 0.185); part(torso, BOX(0.02, 0.33, 0.012), lea, s * 0.07, 0.34, 0.25); }   // the pack, its flap, pockets and straps
  tubeX(torso, 0.055, 0.34, side === 'sov' ? smat(0x6a6442) : smat(0x5d5243), 0, 0.545, 0.19, 9); for (const s of [-1, 1]) tubeX(torso, 0.058, 0.02, lea, s * 0.09, 0.545, 0.19, 9);   // the bedroll
  const head = grp(torso, 0, 0.72, 0);
  part(head, CYL(0.05, 0.06, 0.1, 9), skin, 0, -0.1, 0.01); ball(head, 0.112, skin, 0, 0, 0, 0.88, 1.08, 0.98); ball(head, 0.07, skin, 0, -0.055, -0.03, 0.95, 0.8, 0.95);   // neck and a smooth head: no face on purpose
  const hatC = look.camo ? cloth : smat(C.hat);
  if (hat === 'panama') { part(head, CYL(0.1, 0.12, 0.085, 14), hatC, 0, 0.095, 0); part(head, CYL(0.122, 0.122, 0.022, 14), gear, 0, 0.065, 0); const g = CYL(0.12, 0.205, 0.035, 16); part(head, g, hatC, 0, 0.045, 0); part(head, BOX(0.02, 0.02, 0.008), smat(0xa8241c, 0.4), 0, 0.1, -0.113); }
  else if (hat === 'helmet') { part(head, new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), smat(0x4a5638, 0.6), 0, 0.02, 0).scale.set(0.95, 0.98, 1.08); const g = new THREE.TorusGeometry(0.149, 0.009, 5, 18); g.scale(0.96, 1.09, 1); part(head, g, smat(0x3a4430, 0.6), 0, 0.02, 0, Math.PI / 2); for (const s of [-1, 1]) { part(head, BOX(0.01, 0.15, 0.016), lea, s * 0.103, -0.045, -0.02, 0, 0, s * 0.14); ball(head, 0.009, met, s * 0.142, 0.05, 0.03); } part(head, BOX(0.12, 0.012, 0.016), lea, 0, -0.122, -0.03); }
  else if (hat === 'vdv') { part(head, new THREE.SphereGeometry(0.15, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.53), smat(0x4c5434, 0.8), 0, 0.02, 0).scale.set(0.95, 0.98, 1.08); part(head, CYL(0.1, 0.088, 0.12, 16), smat(0x6b6a4c, 0.95), 0, -0.075, -0.012); }   // the helmet and the neck gaiter pulled up (the rest: vdvHead)
  else if (hat === 'beret') { const g = new THREE.SphereGeometry(0.13, 12, 6); g.scale(1.05, 0.35, 1.05); part(head, g, smat(0x2b4f8a, 0.8), 0.03, 0.1, 0); }
  else if (hat === 'tank') { part(head, new THREE.SphereGeometry(0.14, 12, 8), smat(0x1d1c1a, 0.9), 0, 0.03, 0.01); for (const s of [-1, 1]) part(head, BOX(0.04, 0.09, 0.08), smat(0x1d1c1a), s * 0.13, -0.02, 0); }
  else if (hat === 'pilot') { part(head, new THREE.SphereGeometry(0.155, 14, 10), smat(0xd8d8d0, 0.4), 0, 0.03, 0.01); part(head, BOX(0.2, 0.07, 0.05), smat(0x222a30, 0.1), 0, 0.03, -0.13); }
  else if (hat === 'pakol') { part(head, CYL(0.13, 0.13, 0.08, 12), hatC, 0, 0.09, 0); part(head, new THREE.TorusGeometry(0.12, 0.035, 6, 14), hatC, 0, 0.075, 0, Math.PI / 2); }
  else if (hat === 'turban') { ball(head, 0.115, hatC, 0, 0.07, 0, 1, 0.85, 1); for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(0.115 - i * 0.012, 0.034, 6, 14); part(head, g, hatC, 0, 0.045 + i * 0.03, 0, Math.PI / 2 + (i % 2 ? 0.22 : -0.2), i % 2 ? 0.16 : -0.14); } part(head, BOX(0.06, 0.26, 0.02), hatC, 0.07, -0.08, 0.115, 0.12); }
  if (side === 'muj') ball(head, 0.075, smat(0x1d1813), 0, -0.075, -0.045, 0.95, 0.8, 0.85);   // beard
  if (look.ghillie === 'grass') {   // strands of dry and green grass all over: the sniper's suit from the films
    const gm = [smat(0x6f7a3a), smat(0x8f8f4e), smat(0x56602c), smat(0xa39a5c)];
    for (let i = 0; i < 70; i++) { const onHead = i < 20, l = rand(0.18, 0.4), s = part(onHead ? head : torso, BOX(0.025, l, 0.012), gm[i % 4], rand(-0.2, 0.2), onHead ? rand(-0.02, 0.16) : rand(0.0, 0.62), rand(-0.14, 0.2), rand(-0.6, 0.6), rand(0, 3), rand(-0.6, 0.6)); s.castShadow = false; s.userData.gh = 1; }
    for (const l of legs || []) for (let i = 0; i < 10; i++) part(l.th || l, BOX(0.025, rand(0.15, 0.3), 0.012), gm[i % 4], rand(-0.1, 0.1), rand(-0.45, 0), rand(-0.1, 0.1), rand(-0.5, 0.5), rand(0, 3), rand(-0.5, 0.5)).userData.gh = 1;
  } else if (look.ghillie) for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.11 + Math.random() * 0.06, 0); part(i < 3 ? head : torso, g, cloth, rand(-0.2, 0.2), i < 3 ? rand(0, 0.12) : rand(0.1, 0.6), rand(-0.05, 0.2)).userData.gh = 1; }
  for (const s of [-1, 1]) {
    const sh = grp(torso, s * 0.25, 0.52, 0); ball(sh, 0.077, cloth, -s * 0.02, 0.0, 0, 1, 0.95, 1); limb(sh, 0.066, 0.053, 0.28, cloth, -0.15); if (side === 'sov') part(sh, BOX(0.02, 0.08, 0.08), cloth, s * 0.062, -0.13, 0);
    const el = grp(sh, 0, -0.3, 0); ball(el, 0.055, cloth, 0, 0, 0); limb(el, 0.053, 0.04, 0.22, cloth, -0.11); limb(el, 0.047, 0.047, 0.03, cloth, -0.215); limb(el, 0.032, 0.028, 0.05, skin, -0.245);   // rolled cuff, wrist
    part(el, BOX(0.045, 0.075, 0.072), skin, 0, -0.295, 0); for (let i = 0; i < 4; i++) part(el, BOX(0.04, 0.05, 0.014), skin, -s * 0.012, -0.345, -0.027 + i * 0.018, 0, 0, -s * 0.35); part(el, BOX(0.018, 0.05, 0.018), skin, -s * 0.028, -0.29, -0.042, 0.4); if (s < 0) limb(el, 0.034, 0.034, 0.016, smat(0x1a1815), -0.25);   // hand with fingers, a watch
    arms.push({ sh, el });
  }
  const gun = gunModel(torso, gunKind(side, weapon)); gun.userData.gun = true; gun.userData.rpg = weapon === 'rpg' || weapon === 'stinger';
  if (typeof manCoat === 'function') manCoat({ look, torso, arms, cloth });   // winter clothes (cold.js), seen from afar too
  const far = farParts(body); if (typeof manMore === 'function') manMore({ side, weapon, look: { ...look, hat }, torso, head, legs, arms, gun, cloth, pants, gear, lea, met, skinM: skin, hatM: hatC }); if (typeof manBake === 'function') manBake(body); bake(body); lodAdd(body, far, 28);
  return { root, body, hip, torso, head, legs, arms, gun, ph: Math.random() * 6 };
}
// in deep water: a front crawl when moving, treading water when not; the root stands at the water surface - 1.2
function swimSoldier(m, dt, spd) {
  m.swam = true; m.gun.visible = false;
  const k = m.sw, mv = clamp(spd / 1.4, 0, 1);
  m.mv = lerp(m.mv || 0, mv, Math.min(1, dt * 3));
  const M = m.mv, TAU = Math.PI * 2;
  m.ph += dt * (2.2 + M * 2.6);
  // lie forward on the water when swimming, upright when treading
  const tilt = -(0.25 + 1.15 * M) * k, hipH = lerp(0.95, lerp(0.25, 1.1, M), k);
  m.body.rotation.x = tilt; m.body.position.set(0, hipH - 0.95 * Math.cos(tilt), -0.95 * Math.sin(tilt));
  m.hip.position.y = 0.95; m.torso.rotation.x = 0;
  m.arms.forEach((a, i) => {
    const s = i ? 1 : -1, th = -m.ph + i * Math.PI;   // overhead → pulling under the chest → at the hip → over the back, the arms half a stroke apart
    const crawlX = th, crawlEl = 0.25 + 0.8 * Math.max(0, Math.sin(th)), crawlZ = s * (0.15 + 0.25 * Math.max(0, Math.sin(th)));
    const sc = Math.sin(m.ph * 2 + i * Math.PI), treadX = 1.2 + sc * 0.25, treadZ = s * (0.7 + sc * 0.3), treadEl = 0.7;
    // unwrap the crawl angle next to the treading one so blending never spins the arm the long way round
    const cx = treadX + ((((crawlX - treadX) % TAU) + TAU + Math.PI) % TAU - Math.PI);
    a.sh.rotation.set(lerp(treadX, cx, M), 0, lerp(treadZ, crawlZ, M));
    a.el.rotation.set(lerp(treadEl, crawlEl, M), 0, 0);
  });
  m.legs.forEach((l, i) => {
    const f = Math.sin(m.ph * 3 + i * Math.PI), t = Math.sin(m.ph * 2 + i * Math.PI);
    l.th.rotation.x = lerp(0.35 + t * 0.45, f * 0.35, M); l.kn.rotation.x = lerp(-0.5 - Math.max(0, t) * 0.6, -0.2 - Math.max(0, f) * 0.3, M);
  });
  // the head looks ahead over the water and turns to the side to breathe
  m.head.rotation.x = lerp(0, 1.0, M) * k; m.head.rotation.y = Math.sin(m.ph) * 0.45 * M;
}
// bend an arm so that its hand comes to a point of the weapon, the elbow down and out
const _aT = V3(), _aP = V3(), _aW = V3(), _aM = new THREE.Matrix4(), _aN = new THREE.Matrix4(), _aU = V3(), _aV = V3(), _aX = V3();
function armTo(arm, sx, gun, x, y, z, s) {
  _aT.set(x, y, z).applyMatrix4(gun.matrix); _aT.x -= sx; _aT.y -= 0.52;
  const A = 0.3, B = 0.31, d = clamp(_aT.length(), 0.14, 0.605), be = Math.acos(clamp((d * d - A * A - B * B) / (2 * A * B), -1, 1));
  _aT.normalize(); _aP.set(s * 0.55, -1, 0.25); _aP.addScaledVector(_aT, -_aP.dot(_aT)).normalize(); _aW.crossVectors(_aT, _aP); _aM.makeBasis(_aT, _aP, _aW);
  _aU.set(0, -(A + B * Math.cos(be)), -B * Math.sin(be)).normalize(); _aV.set(0, 0, 1).addScaledVector(_aU, -_aU.z).normalize(); _aX.crossVectors(_aU, _aV); _aN.makeBasis(_aU, _aV, _aX).transpose();
  arm.sh.quaternion.setFromRotationMatrix(_aM.multiply(_aN)); arm.el.rotation.set(be, 0, 0);
}
// pose a soldier: walk/run cycle, crouch, aiming the weapon along `pitch`, or falling dead
const _dQ = new THREE.Quaternion(), _dR = new THREE.Quaternion(), _dE = new THREE.Euler(), _dV = V3();
function animSoldier(m, dt, spd, crouch, pitch, aim, dead, swim) {
  m.sw = lerp(m.sw || 0, swim && !dead ? 1 : 0, Math.min(1, dt * 4));
  if (m.sw > 0.01) { swimSoldier(m, dt, spd); return; }
  if (m.swam) { m.swam = false; m.body.rotation.x = 0; m.body.position.set(0, 0, 0); m.head.rotation.y = 0; m.gun.visible = true; m.arms.forEach(a => a.sh.rotation.z = 0); }
  if (dead) {   // he falls full length and lies on the slope, limbs flung out, the weapon beside him
    if (m.dDone) return; const D = m.dP || (m.dP = { back: (m.fallDir || (Math.random() < 0.5 ? -1 : 1)) > 0, k: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => Math.random()), sh: m.arms.map(a => a.sh.quaternion.clone()), el: m.arms.map(a => a.el.quaternion.clone()), th: m.legs.map(l => [l.th.rotation.x, l.kn.rotation.x]), h: m.hip.position.y, tx: m.torso.rotation.x, gp: m.gun.position.clone(), gq: m.gun.quaternion.clone() });
    m.deadT = (m.deadT || 0) + dt; const t = Math.min(1, m.deadT / 0.75), k = t * t * (3 - 2 * t), r = D.k, dir = D.back ? 1 : -1, P = m.root.position, yaw = m.root.rotation.y;
    if (!D.sl) {   // the lie of the ground along and across him; flat where he is not on open ground
      const ux = Math.sin(yaw) * dir, uz = Math.cos(yaw) * dir, g = (a, b) => { const h = groundH(P.x + ux * a - uz * b, P.z + uz * a + ux * b); return Math.abs(h - P.y) < 1.3 ? h : P.y; }; D.sl = [Math.atan2(g(1.7, 0) - g(0, 0), 1.7), Math.atan2(g(0.9, 0.35) - g(0.9, -0.35), 0.7)]; D.dy = Math.max(0, g(0.85, 0) - (g(1.7, 0) + g(0, 0)) / 2);
    }
    m.body.rotation.set(dir * (Math.PI / 2 * k) - dir * D.sl[0] * k, -D.sl[1] * k, 0); m.body.position.set(0, (0.135 + D.dy) * k, 0); m.hip.position.y = lerp(D.h, 0.95, k); m.torso.rotation.x = lerp(D.tx, 0, k);
    m.legs.forEach((l, i) => { const s = i ? 1 : -1, bent = D.back && r[0] < 0.55 && (r[1] < 0.5) === !!i; l.th.rotation.set(lerp(D.th[i][0], bent ? 0.62 : D.back ? -0.03 : 0.03, k), 0, s * (0.08 + r[2 + i] * 0.26) * k); l.kn.rotation.set(lerp(D.th[i][1], bent ? -1.2 : -0.04, k), s * (r[4] - 0.2) * 0.5 * k, 0); });
    m.arms.forEach((a, i) => { const s = i ? 1 : -1, up = D.back ? 0.45 + r[5 + i] * 1.25 : 0.4 + r[5 + i] * 2.1; _dE.set(-dir * 0.13, 0, s * up); a.sh.quaternion.copy(D.sh[i]).slerp(_dQ.setFromEuler(_dE), k); _dE.set(0.12, 0, s * (r[7 + i] - 0.3) * 1.1); a.el.quaternion.copy(D.el[i]).slerp(_dQ.setFromEuler(_dE), k); });
    m.head.rotation.set(D.back ? 0.1 * k : 0.12 * k, (r[9] < 0.5 ? -1 : 1) * (D.back ? 0.25 + r[9] * 0.5 : 1.15) * k, 0);
    { const s = r[8] < 0.5 ? -1 : 1, G = m.gun; _dV.set(s * (0.5 + r[3] * 0.18), 0.12 + r[4] * 0.3, dir * 0.1); G.position.copy(D.gp).lerp(_dV, k); _dQ.setFromEuler(_dE.set(-Math.PI / 2, 0, Math.PI / 2)).premultiply(_dR.setFromAxisAngle(_dV.set(0, 0, 1), s * (r[7] - 0.5) * 0.9)); G.quaternion.copy(D.gq).slerp(_dQ, k); }   // flat on its side
    if (t >= 1) m.dDone = true; return;
  }
  if (m.dP) { m.dP = null; m.dDone = false; m.deadT = 0; m.body.rotation.set(0, 0, 0); m.body.position.set(0, 0, 0); m.head.rotation.set(0, 0, 0); for (const l of m.legs) { l.th.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); } }
  m.ph += dt * (spd > 3.5 ? 11 : 7.5) * (spd > 0.2 ? 1 : 0);
  const a = Math.min(1, spd / 3), sw = Math.sin(m.ph) * 0.7 * a;
  m.cr = lerp(m.cr || 0, crouch ? 1 : 0, Math.min(1, dt * 8));
  m.hip.position.y = 0.95 - m.cr * 0.38 + Math.abs(Math.cos(m.ph)) * 0.05 * a;
  m.legs.forEach((l, i) => { const s = i ? -sw : sw; l.th.rotation.x = s + m.cr * 1.1; l.kn.rotation.x = -Math.max(0, -s) * 0.9 - m.cr * 1.6; });   // positive x: thigh forward; the knee folds the shin back
  m.torso.rotation.x = -m.cr * 0.25 + (spd > 3.5 ? -0.25 : 0);
  const ap = aim ? pitch : -0.5;
  // the weapon along the line of sight, its butt at the shoulder (or held low across the body), both hands on it
  const G = m.gun, rpg = G.userData.rpg;
  if (rpg) { G.position.set(0.18, 0.62, -0.1); G.rotation.set(ap, 0, 0); }
  else if (aim) { G.position.set(0.1, 0.55 + Math.sin(ap) * 0.36, -Math.cos(ap) * 0.36); G.rotation.set(ap, 0, 0); }
  else { G.position.set(0.07, 0.34, -0.29); G.rotation.set(ap, 0.45, 0); }
  G.updateMatrix(); armTo(m.arms[1], 0.25, G, 0, -0.1, rpg ? -0.1 : 0.14, 1); armTo(m.arms[0], -0.25, G, 0, -0.045, rpg ? -0.27 : -0.13, -1);
  m.head.rotation.x = aim ? ap * 0.5 : 0;
}

// ======================= FIRST-PERSON WEAPONS =======================
// the rifle in the player's hands; `kind` picks the shape: AK family, RPK, PKM, SVD with its scope, or the old Lee-Enfield "Bur"
function buildViewGun(side, kind = 'ak', sleeveMat = null) {
  const P = { ak: { bar: 0.45 }, aks: { bar: 0.24, short: 1 }, rpk: { bar: 0.62, mag: 'long' }, pkm: { bar: 0.62, mag: 'box', body: 0.1 }, svd: { bar: 0.66, mag: 'short', scope: 1, wood: 0x6b4526 }, bur: { bar: 0.62, mag: 'none', wood: 0x6e4a2a, full: 1 }, m16: { bar: 0.5, west: 1, carry: 1, mag: 'straight' }, car15: { bar: 0.3, west: 1, carry: 1, mag: 'straight', short: 1 }, fal: { bar: 0.54, west: 1, mag: 'fal' }, m60: { bar: 0.62, west: 1, mag: 'box', body: 0.11 } }[kind] || { bar: 0.45 };
  const g = new THREE.Group(), w = grp(g);
  const furn = smat(P.west ? 0x262624 : P.wood || (side === 'sov' ? 0x7a3417 : 0x6e4526), 0.55), metal = smat(0x1f1f1e, 0.4);
  const B = P.bar, front = -0.2 - B;
  part(w, BOX(0.06, P.body || 0.08, 0.42), metal, 0, 0, 0);
  part(w, BOX(0.055, 0.025, 0.38), smat(0x2b2b29, 0.4), 0, 0.05, 0.02);
  tubeZ(w, 0.012, B, metal, 0, 0.01, -0.2 - B / 2, 8); tubeZ(w, 0.019, 0.08, metal, 0, 0.01, front - 0.02, 8);
  if (P.full) part(w, BOX(0.06, 0.07, B + 0.05), furn, 0, -0.01, -0.2 - B / 2 + 0.05);   // the long wooden fore-end of the Bur
  else { tubeZ(w, 0.014, Math.min(0.3, B * 0.55), metal, 0, 0.045, -0.3, 8); part(w, BOX(0.055, 0.06, 0.22), furn, 0, -0.005, -0.26); }
  part(w, BOX(0.008, 0.05, 0.02), metal, 0, 0.045, front + 0.08);   // front sight
  part(w, BOX(0.03, 0.02, 0.05), metal, 0, 0.055, -0.14);   // rear sight
  if (!P.short) { part(w, BOX(0.045, 0.07, 0.32), furn, 0, -0.025, 0.35); part(w, BOX(0.045, 0.12, 0.08), furn, 0, -0.08, 0.5); }   // stock
  else part(w, BOX(0.02, 0.06, 0.3), metal, 0, -0.02, 0.33);   // folding stock
  const grip = part(w, BOX(0.04, 0.11, 0.05), furn, 0, -0.09, 0.12); grip.rotation.x = -0.3;
  const magM = side === 'sov' && !P.wood ? furn : metal;
  if (!P.mag) { const mag = part(w, BOX(0.035, 0.2, 0.075), magM, 0, -0.13, -0.06); mag.rotation.x = 0.4; }
  else if (P.mag === 'long') { const mag = part(w, BOX(0.035, 0.28, 0.08), magM, 0, -0.17, -0.06); mag.rotation.x = 0.45; }
  else if (P.mag === 'box') { part(w, BOX(0.1, 0.13, 0.13), smat(0x3d4129, 0.7), -0.06, -0.11, -0.03); part(w, BOX(0.02, 0.1, 0.3), metal, 0, -0.06, front + 0.25); }   // ammo box and bipod
  else if (P.mag === 'short') part(w, BOX(0.035, 0.12, 0.08), metal, 0, -0.09, -0.05);
  else if (P.mag === 'straight') part(w, BOX(0.03, 0.17, 0.065), metal, 0, -0.12, -0.06, 0.12);
  else if (P.mag === 'fal') part(w, BOX(0.035, 0.15, 0.08), metal, 0, -0.11, -0.06, 0.08);
  if (P.carry) { part(w, BOX(0.025, 0.05, 0.2), metal, 0, 0.085, -0.02); part(w, BOX(0.01, 0.07, 0.02), metal, 0, 0.07, front + 0.12); }   // the carry handle and the front sight post
  if (P.scope) { tubeZ(w, 0.022, 0.3, metal, 0, 0.1, -0.04, 12); tubeZ(w, 0.03, 0.05, metal, 0, 0.1, -0.2, 12); part(w, BOX(0.02, 0.05, 0.05), metal, -0.03, 0.07, -0.04); }
  // the hands in their sleeves
  const sleeve = sleeveMat || smat(side === 'sov' ? SOLD.sov.body : 0x6f6252), skin = smat(side === 'sov' ? 0xd9a988 : 0xb9876a, 0.7);
  part(w, BOX(0.06, 0.07, 0.1), skin, -0.02, -0.06, 0.12); part(w, BOX(0.09, 0.09, 0.35), sleeve, -0.05, -0.12, 0.33, 0.3, 0.25);
  part(w, BOX(0.07, 0.06, 0.11), skin, 0.01, -0.035, -0.28); part(w, BOX(0.09, 0.09, 0.4), sleeve, 0.09, -0.12, -0.08, 0.25, -0.6);
  bake(w);
  const muz = mark(w, 'muzzle', 0, 0.01, front - 0.06);
  return { g, w, muz };
}
const buildViewAK = side => buildViewGun(side, 'ak');
function buildViewRPG() {
  const g = new THREE.Group(), w = grp(g);
  tubeZ(w, 0.04, 0.95, smat(0x3c4232, 0.6), 0, 0, 0, 12); tubeZ(w, 0.065, 0.22, smat(0x6b4a2c), 0, 0, -0.05, 12);
  tubeZ(w, 0.06, 0.12, smat(0x2a2a28), 0, 0, 0.5, 12, 0.08);
  part(w, BOX(0.03, 0.1, 0.04), smat(0x2a2a28), 0, -0.08, 0.05); part(w, BOX(0.03, 0.1, 0.04), smat(0x2a2a28), 0, -0.08, -0.2);
  const head = grp(w, 0, 0, -0.5); tubeZ(head, 0.03, 0.18, smat(0x4a5238), 0, 0, -0.05, 8); part(head, CYL(0.07, 0.07, 0.1, 12), smat(0x4a5238), 0, 0, -0.2, Math.PI / 2); part(head, new THREE.ConeGeometry(0.07, 0.25, 12), smat(0x4a5238), 0, 0, -0.38, -Math.PI / 2);
  bake(head); head.userData.keep = true;
  bake(w);
  return { g, w, head, muz: mark(w, 'muzzle', 0, 0, -0.55) };
}
function buildViewStinger() {
  const g = new THREE.Group(), w = grp(g);
  tubeZ(w, 0.045, 1.5, smat(0x4b5133, 0.6), 0, 0, -0.1, 12);
  part(w, BOX(0.03, 0.14, 0.06), smat(0x2a2a28), 0, -0.1, 0.1); part(w, BOX(0.18, 0.13, 0.25), smat(0x3d4129), 0.09, -0.06, -0.05);   // grip, battery and seeker unit
  part(w, BOX(0.012, 0.18, 0.012), smat(0x222222), -0.08, 0.1, -0.3); part(w, BOX(0.16, 0.012, 0.012), smat(0x222222), -0.08, 0.18, -0.3);   // IFF antenna
  bake(w);
  return { g, w, muz: mark(w, 'muzzle', 0, 0, -0.85) };
}
function buildMine(kind) {
  const g = new THREE.Group();
  if (kind === 'tm62') { part(g, CYL(0.16, 0.16, 0.11, 16), smat(0x4b5233, 0.7), 0, 0.02, 0); part(g, CYL(0.04, 0.04, 0.04, 8), smat(0x2a2a28), 0, 0.08, 0); }
  else if (kind === 'm15') { part(g, CYL(0.17, 0.17, 0.12, 8), smat(0x56603a, 0.6), 0, 0.02, 0); part(g, CYL(0.05, 0.05, 0.03, 10), smat(0x222222), 0, 0.09, 0); }
  else if (kind === 'pmn') part(g, CYL(0.055, 0.055, 0.055, 12), smat(0x4b5233, 0.7), 0, 0.01, 0);
  bake(g); return g;
}

// ======================= TROOP CABIN =======================
// the inside of a BMP, BTR or Mi-8 for the trooper's ride: benches, the guys, a lamp, the rear doors
const CABIN_LIGHT = new THREE.PointLight(0xffc690, 0, 7, 1.4); scene.add(CABIN_LIGHT);
const CABIN_DIM = { bmp: [1.8, 1.3, 2.9, 0.55], btr: [2.2, 1.45, 3.5, 0.6], mi8: [2.3, 1.8, 5.2, 0.5], an12: [3.0, 2.3, 9.4, 0.4], c130: [3.0, 2.5, 9.4, 0.4], il76: [3.4, 2.8, 11, 0.4], c141: [3.4, 2.8, 11, 0.4], m113: [2.1, 1.4, 3.0, 0.5], uh1: [2.3, 1.45, 2.9, 0.5] };   // width, height, length, floor
function sitPose(m) {
  m.hip.position.y = 0.5; m.body.rotation.x = 0;
  m.legs.forEach((l, i) => { l.th.rotation.set(1.45, 0, (i ? 1 : -1) * 0.08); l.kn.rotation.set(-1.4, 0, 0); });
  m.torso.rotation.set(0.06, 0, 0);
  m.arms[0].sh.rotation.set(0.75, 0, -0.2); m.arms[0].el.rotation.set(0.9, 0, 0);
  m.arms[1].sh.rotation.set(0.55, 0, 0.3); m.arms[1].el.rotation.set(1.15, 0, 0);
  if (m.gun.userData.rpg) { m.gun.position.set(0.2, 0.25, -0.22); m.gun.rotation.set(1.45, 0, 0); }
  else { m.gun.position.set(0.04, 0.08, -0.3); m.gun.rotation.set(1.35, 0, 0.05); }
}
function buildCabin(type, side, n) {
  const [W, H, L, fy] = CABIN_DIM[type] || CABIN_DIM.btr, heli = type === 'mi8' || type === 'uh1';
  const root = new THREE.Group(), g = grp(root, 0, fy, 0), own = [];
  const M = (o) => { const m = linMat(o); own.push(m); return m; };
  const wall = M(new THREE.MeshStandardMaterial({ color: heli ? 0x737866 : 0x4f5c42, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }));
  const floorM = M(new THREE.MeshStandardMaterial({ color: 0x3c3c36, roughness: 0.55, metalness: 0.55 }));
  const dark = smat(0x26271f, 0.8), benchM = smat(heli ? 0x8a7a5a : 0x5b4b37, 0.85);
  const glass = M(new THREE.MeshBasicMaterial({ color: 0xd5e3ec })), lamp = M(new THREE.MeshBasicMaterial({ color: 0xffe0b0 }));
  part(g, BOX(W, 0.06, L), floorM, 0, -0.03, 0);
  part(g, BOX(W, 0.06, L), wall, 0, H + 0.03, 0);
  for (const s of [-1, 1]) part(g, BOX(0.06, H, L), wall, s * (W / 2 + 0.03), H / 2, 0);
  part(g, BOX(W, H, 0.06), wall, 0, H / 2, -L / 2 - 0.03);
  for (let z = -L / 2 + 0.4; z < L / 2 - 0.2; z += 0.7) { for (const s of [-1, 1]) part(g, BOX(0.05, H, 0.07), dark, s * (W / 2 - 0.02), H / 2, z); part(g, BOX(W, 0.05, 0.07), dark, 0, H - 0.02, z); }
  for (const s of [-1, 1]) { part(g, BOX(0.42, 0.08, L - 0.5), benchM, s * (W / 2 - 0.24), 0.42, -0.1); part(g, BOX(0.05, 0.42, L - 0.5), benchM, s * (W / 2 - 0.05), 0.72, -0.1); }
  part(g, BOX(0.42, 0.25, 0.3), smat(0x4a5233), 0.1, 0.125, -L / 2 + 0.3);                // an ammo box
  part(g, BOX(0.3, 0.35, 0.22), smat(0x3b4030, 0.6), -W / 2 + 0.2, H - 0.45, -L / 2 + 0.25);   // the radio
  part(g, BOX(0.26, 0.05, 0.3), smat(0x5a5a3a), W / 2 - 0.3, H - 0.25, -0.4);             // kit on the rack
  part(g, BOX(0.14, 0.05, 0.14), lamp, 0, H - 0.04, 0.2);
  if (heli) for (let z = -L / 2 + 0.8; z < L / 2 - 0.6; z += 0.9) for (const s of [-1, 1]) part(g, new THREE.CircleGeometry(0.16, 14), glass, s * (W / 2 - 0.004), 1.2, z, 0, -s * Math.PI / 2);
  else for (let z = -L / 2 + 0.6; z < L / 2 - 0.4; z += 1.1) for (const s of [-1, 1]) part(g, BOX(0.02, 0.07, 0.2), glass, s * (W / 2 - 0.01), H - 0.3, z);
  // the rear doors: two leaves on side hinges
  const doors = [];
  for (const s of [-1, 1]) {
    const hinge = grp(g, s * W / 2, 0, L / 2);
    part(hinge, BOX(W / 2, H, 0.07), wall, -s * W / 4, H / 2, 0);
    part(hinge, BOX(0.04, 0.06, 0.16), dark, -s * (W / 2 - 0.12), H / 2, -0.06);
    if (!heli) part(hinge, BOX(0.16, 0.06, 0.02), glass, -s * W / 4, H - 0.35, -0.04);
    doors.push({ hinge, s });
  }
  // the guys on the benches; the seat by the door on the left is yours
  const seats = [], per = Math.max(1, Math.floor((L - 1.1) / 0.62));
  for (const s of [-1, 1]) for (let i = 0; i < per; i++) seats.push([s, L / 2 - 0.55 - i * 0.62]);
  const me = seats.shift(); seats.sort((a, b) => b[1] - a[1]);
  const men = [], hats = side === 'sov' ? ['panama', 'helmet', 'vdv', 'vdv'] : [undefined];
  for (let i = 0; i < Math.min(n, seats.length); i++) {
    const [s, z] = seats[i], m = buildSoldier(side, pick(['ak', 'ak', 'ak', 'pkm', 'rpg']), { hat: pick(hats) });
    sitPose(m); m.root.position.set(s * (W / 2 - 0.3), 0, z); m.root.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2; g.add(m.root);
    men.push({ m, ph: Math.random() * 6, look: 0, lt: rand(1, 4) });
  }
  const eye = new THREE.Object3D(); eye.rotation.order = 'YXZ'; eye.position.set(me[0] * (W / 2 - 0.3), 1.02, me[1]); g.add(eye);
  const lampP = new THREE.Object3D(); lampP.position.set(0, H - 0.15, 0.2); g.add(lampP);
  return { root, g, doors, men, eye, lampP, lampM: lamp, own, W, H, L, eyeY: 1.02 };
}
function disposeCabin(c) {
  scene.remove(c.root);
  c.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  c.own.forEach(m => m.dispose());
}

// ======================= PARACHUTE =======================
let CHUTE_G = null;
function buildChute() {
  if (!CHUTE_G) {
    const cg = new THREE.SphereGeometry(3.2, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2.6); cg.scale(1, 0.55, 1);
    const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; pts.push(0, 1.45, 0, Math.cos(a) * 2.98, 5.82, Math.sin(a) * 2.98); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    CHUTE_G = { cg, lg, cm: linMat(new THREE.MeshStandardMaterial({ color: 0xcfcab2, roughness: 0.9, side: THREE.DoubleSide })), lm: new THREE.LineBasicMaterial({ color: 0x3a3a34 }) };
  }
  const g = new THREE.Group(), c = new THREE.Mesh(CHUTE_G.cg, CHUTE_G.cm); c.position.y = 5.2; c.castShadow = true; g.add(c, new THREE.LineSegments(CHUTE_G.lg, CHUTE_G.lm));
  g.scale.setScalar(0.05); scene.add(g); return g;   // it unfolds in the update
}

// An-12: the four-engine transport with the paratroopers; high wing, glazed nose, upswept tail with the ramp
function buildAn12(west = false) {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-16, 33, t => {
    const w = t < 0.12 ? lerp(0.5, 1.75, Math.sqrt(t / 0.12)) : t < 0.66 ? 1.8 : lerp(1.8, 0.45, (t - 0.66) / 0.34);
    const h = t < 0.12 ? lerp(0.6, 1.9, Math.sqrt(t / 0.12)) : t < 0.66 ? 1.95 : lerp(1.95, 0.55, (t - 0.66) / 0.34);
    return [w, h, t < 0.66 ? 0 : lerp(0, 1.4, (t - 0.66) / 0.34)];
  }, 26, 24), west ? M.wtan : M.grey));
  if (west) { const n = new THREE.SphereGeometry(1, 18, 12); n.scale(0.52, 0.62, 0.8); part(b, n, M.black, 0, 0, -15.95); } else { const n = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); n.scale(1.1, 0.95, 1.65); part(b, n, M.glass, 0, -0.5, -14.3); }   // the navigator's glazed nose
  const c = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(1.2, 0.6, 1.8); part(b, c, M.glass, 0, 1.4, -13);   // the cockpit
  const sk = west ? M.wtan : M.grey;
  part(b, wingGeo([[-19, -1.6], [19, -0.6], [19, 1.6], [-19, 1.6]].map(([x, z]) => [x, Math.abs(x) > 2 ? z + Math.abs(x) * 0.04 : z]), 0.45), sk, 0, 1.9, -2);
  const props = [];
  for (const x of [-10.5, -5.5, 5.5, 10.5]) {
    tubeZ(b, 0.75, 4.6, sk, x, 1.4, -3.6, 12); part(b, new THREE.ConeGeometry(0.4, 0.8, 10), M.black, x, 1.4, -6.3, -Math.PI / 2);
    const p = grp(root, x, 1.4, -6.1), bl = smat(0x1e1e1c, 0.6);
    for (let i = 0; i < 4; i++) part(p, BOX(0.28, 2.0, 0.06), bl, 0, 0, 0, 0, 0, i * Math.PI / 2).position.set(Math.sin(i * Math.PI / 2) * 1, Math.cos(i * Math.PI / 2) * 1, 0);
    props.push(p);
  }
  part(b, wingGeo([[0, 14], [6.5, 17.2], [6.5, 18.4], [0, 18], [-6.5, 18.4], [-6.5, 17.2]], 0.25), sk, 0, 2.2, 0);
  part(b, finGeo([[0, -3.5], [6.2, 1.6], [6.4, 3.4], [0, 3.6]], 0.35), sk, 0, 2.0, 14.6);
  const ins = west ? M.mark : M.star; part(b, BOX(0.05, 1.4, 1.4), ins, 0.2, 5.2, 16.8); part(b, BOX(0.05, 1.4, 1.4), ins, -0.2, 5.2, 16.8);
  part(b, BOX(1.4, 0.06, 5), M.black, 0, 0.0, 11.5, -0.27);   // the ramp
  tubeZ(b, 0.55, 1.2, M.glass, 0, 1.4, 17.4, 10);   // tail gunner
  bake(b);
  return { root, props, muz: mark(b, 'muzzle', 0, 1.4, 18), half: V3(19, 3, 17), cy: 0.3, eye: V3(0, 1.6, -13) };
}

// ======================= THE MUJAHIDEEN'S AIR ARM (fictional) =======================
// Western-type aircraft flown by the mujahideen side, in their own green markings
M.wgrey = new THREE.MeshStandardMaterial({ color: 0x7c8580, roughness: 0.6, metalness: 0.4 });
M.wtan = new THREE.MeshStandardMaterial({ color: 0x8e7d58, roughness: 0.75, metalness: 0.25 });
M.pick = new THREE.MeshStandardMaterial({ color: 0xa39a84, roughness: 0.6 });
M.wolive = new THREE.MeshStandardMaterial({ color: 0x5a5f3e, roughness: 0.8, metalness: 0.2 });
M.mark = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, map: canvasTex(64, 64, c => {
  c.clearRect(0, 0, 64, 64); c.fillStyle = '#f2f0e6'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
  c.fillStyle = '#1f7a35'; c.beginPath(); c.arc(32, 32, 25, 0, 7); c.fill(); c.fillStyle = '#f2f0e6'; c.fillRect(14, 29, 36, 6);
}) });
const marks = (b, x, y, z, s = 1.2) => { part(b, BOX(0.04, s, s), M.mark, x, y, z); part(b, BOX(0.04, s, s), M.mark, -x, y, z); };
function buildF4() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-9.5, 19, t => {
    const w = t < 0.25 ? lerp(0.41, 0.75, Math.sin(t / 0.25 * 1.5708)) : t < 0.75 ? lerp(0.75, 1.25, Math.min(1, (t - 0.25) * 6)) : lerp(1.25, 0.8, (t - 0.75) / 0.25);
    const h = t < 0.25 ? lerp(0.41, 0.75, Math.sin(t / 0.25 * 1.5708)) : t < 0.75 ? 0.85 : lerp(0.85, 0.6, (t - 0.75) / 0.25);
    return [w, h, t < 0.25 ? lerp(-0.1, 0.1, t / 0.25) : 0.1];
  }, 20, 24), M.wtan));
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.5, 0.55, 2.4); part(b, c, M.glass, 0, 0.75, -4.6);
  part(b, new THREE.ConeGeometry(0.42, 1.6, 14), M.wgrey, 0, -0.1, -10.2, -Math.PI / 2);   // radome
  for (const s of [-1, 1]) { tubeZ(b, 0.55, 0.3, M.black, s * 0.65, -0.1, 9.6, 12); tubeZ(b, 0.5, 2.2, M.wgrey, s * 1.2, 0.1, -3.4, 12); }
  for (const s of [-1, 1]) part(b, wingGeo([[0, -2.5], [s * 4.6, 1.8], [s * 4.6, 3.4], [0, 3.6]].map(([x, z]) => [x + s * 1, z]), 0.2), M.wtan, 0, -0.1, 0);
  for (const s of [-1, 1]) part(b, wingGeo([[0, 1.9], [s * 1.6, 2.8], [s * 1.6, 3.5], [0, 3.6]]  , 0.12), M.wtan, s * 5.55, -0.1, 0, 0, 0, s * 0.21);   // the tips bent up
  for (const s of [-1, 1]) part(b, wingGeo([[0, 7.6], [s * 3, 9.6], [s * 3, 10.4], [0, 10.4]], 0.12), M.wtan, 0, 0.2, 0, 0, 0, -s * 0.38);   // the tailplane bent down
  part(b, finGeo([[0, 5.6], [3.2, 8.6], [3.4, 10], [0, 10]], 0.2), M.wtan, 0, 0.6, 0);
  marks(b, 1.0, 0.2, 2.5, 0.9);
  for (const s of [-1, 1]) tubeZ(b, 0.18, 2.4, M.wgrey, s * 3.2, -0.6, 0.6, 8);   // pylons with stores
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0, -0.6, -7), half: V3(6, 1.5, 9.6), cy: 0, eye: V3(0, 1, -4.6), podL: mark(b, 'pl', -3.2, -0.6, -0.8), podR: mark(b, 'pr', 3.2, -0.6, -0.8) };
}
// MiG-25: a big twin-finned interceptor of steel, box intakes, a high wing, two huge nozzles
function buildMiG25() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-10.5, 21, t => {
    const w = t < 0.22 ? lerp(0.12, 0.62, Math.sqrt(t / 0.22)) : t < 0.38 ? lerp(0.62, 1.9, (t - 0.22) / 0.16) : t < 0.92 ? 1.9 : lerp(1.9, 1.6, (t - 0.92) / 0.08);
    const h = t < 0.22 ? lerp(0.12, 0.7, Math.sqrt(t / 0.22)) : t < 0.38 ? lerp(0.7, 0.85, (t - 0.22) / 0.16) : 0.85;
    return [w, h, t < 0.22 ? lerp(-0.15, 0.12, t / 0.22) : 0.12];
  }, 20, 26), M.silver));
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.45, 0.5, 1.7); part(b, c, M.glass, 0, 0.72, -5.6);
  part(b, new THREE.ConeGeometry(0.4, 1.4, 14), M.silver, 0, 0, -11.2, -Math.PI / 2);
  for (const s of [-1, 1]) {
    part(b, BOX(1.25, 1.55, 5.6), M.silver, s * 1.55, 0.05, -2.6);
    part(b, BOX(1.15, 1.4, 0.05), M.black, s * 1.6, 0.05, -5.42, 0, 0, s * 0.05);   // the intake mouths
    part(b, wingGeo([[0, -1.6], [s * 5.2, 3.3], [s * 5.2, 4.6], [0, 5.2]].map(([x, z]) => [x + s * 1.8, z]), 0.16), M.silver, 0, 0.62, 0, 0, 0, -s * 0.06);
    part(b, wingGeo([[0, 7.0], [s * 2.6, 9.4], [s * 2.6, 10.2], [0, 10.2]].map(([x, z]) => [x + s * 1.5, z]), 0.1), M.silver, 0, 0.0, 0);
    part(b, finGeo([[0, 5.4], [3.2, 8.6], [3.2, 9.8], [0, 10.0]], 0.14), M.silver, s * 1.25, 0.8, 0, 0, 0, -s * 0.14);
    part(b, BOX(0.03, 0.8, 0.8), M.star, s * 1.55, 2.4, 8.4, 0, 0, -s * 0.14);
    tubeZ(b, 0.78, 0.6, M.black, s * 0.85, 0.05, 10.6, 14);
  }
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0, -0.7, -6), half: V3(7, 1.4, 10.6), cy: 0, eye: V3(0, 1.15, -5.6), nozzles: [[-0.85, 0.05, 11.2], [0.85, 0.05, 11.2]] };
}
// wings that swing on a pivot: outline drawn spread out (left wing mirrored), the pivot turns them back
function swingWings(root, px, py, pz, pts, mat) {
  const list = [];
  for (const s of [-1, 1]) {
    const g = grp(root, s * px, py, pz);
    const w = part(g, wingGeo(pts.map(([x, z]) => [x * s, z]), 0.13), mat, 0, 0, 0); w.castShadow = true;
    part(g, CYL(0.28, 0.28, 0.2, 10), mat, 0, 0.05, 0.6);   // the pivot
    list.push({ g, s });
  }
  return list;
}
// MiG-23: the Soviet swing-wing fighter, side intakes, one tall fin
function buildMiG23() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-8.5, 17, t => { const w = t < 0.25 ? lerp(0.35, 0.62, Math.sin(t / 0.25 * 1.5708)) : t < 0.85 ? 0.75 : lerp(0.75, 0.55, (t - 0.85) / 0.15); const h = t < 0.25 ? lerp(0.35, 0.68, Math.sin(t / 0.25 * 1.5708)) : 0.8; return [w, h, t < 0.25 ? lerp(-0.1, 0.1, t / 0.25) : 0.1]; }, 18, 22), M.wtan));
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.44, 0.5, 1.5); part(b, c, M.glass, 0, 0.68, -4.3);
  part(b, new THREE.ConeGeometry(0.36, 1.3, 14), M.wgrey, 0, 0, -9.1, -Math.PI / 2);
  for (const s of [-1, 1]) {
    part(b, BOX(0.75, 1.15, 4.2), M.wtan, s * 1.0, 0.05, -1.4);
    part(b, BOX(0.68, 1.05, 0.05), M.black, s * 1.0, 0.05, -3.52);
    part(b, wingGeo([[0, -1.6], [s * 1.1, 0.1], [s * 1.1, 2.4], [0, 2.6]].map(([x, z]) => [x + s * 0.9, z]), 0.16), M.wtan, 0, 0.3, 0);   // the fixed glove
    part(b, wingGeo([[0, 5.8], [s * 2.6, 7.8], [s * 2.6, 8.5], [0, 8.4]].map(([x, z]) => [x + s * 0.6, z]), 0.1), M.wtan, 0, 0.1, 0);
  }
  part(b, finGeo([[0, 3.0], [3.4, 6.2], [3.4, 7.4], [0, 7.8]], 0.14), M.wtan, 0, 0.65, 0);
  part(b, finGeo([[0, 5.8], [-1.1, 6.9], [-1.1, 7.6], [0, 7.8]], 0.1), M.wtan, 0, -0.6, 0);
  part(b, BOX(0.03, 0.8, 0.8), M.star, 0.08, 2.3, 6.6);
  tubeZ(b, 0.55, 0.4, M.black, 0, 0.05, 8.6, 14);
  bake(b);
  const wings = swingWings(root, 1.9, 0.32, -0.4, [[0, 0], [6.0, 1.3], [6.0, 2.3], [0, 3.4]], M.wtan);
  return { root, wings, muz: mark(b, 'muzzle', 0, -0.6, -5), half: V3(7.5, 1.3, 8.6), cy: 0, eye: V3(0, 1.1, -4.3), nozzles: [[0, 0.05, 9.0]] };
}
// F-14 Tomcat: a navy interceptor, two engines wide apart, wings swept back, twin fins
function buildF14() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-10, 9, t => { const w = lerp(0.12, 0.72, Math.min(1, Math.sqrt(t / 0.5))), h = lerp(0.12, 0.78, Math.min(1, Math.sqrt(t / 0.5))); return [w, h, lerp(-0.2, 0.15, Math.min(1, t * 2))]; }, 16, 18), M.wgrey));
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.48, 0.55, 2.4); part(b, c, M.glass, 0, 0.82, -5.0);
  part(b, BOX(3.4, 0.42, 11.5), M.wgrey, 0, 0.05, 3.2);   // the flat "pancake" between the engines
  for (const s of [-1, 1]) {
    part(b, BOX(1.05, 1.3, 3.4), M.wgrey, s * 1.75, -0.05, -2.2);
    part(b, BOX(0.95, 1.15, 0.05), M.black, s * 1.75, -0.05, -3.93);
    tubeZ(b, 0.62, 9.5, M.wgrey, s * 1.75, -0.05, 4.2, 14);
    tubeZ(b, 0.58, 0.5, M.black, s * 1.75, -0.05, 9.2, 14);
    part(b, wingGeo([[0, -6.2], [s * 1.6, -1.2], [0, -1.2]].map(([x, z]) => [x + s * 1.7, z]), 0.14), M.wgrey, 0, 0.2, 0);   // the glove
    part(b, wingGeo([[0, 6.4], [s * 3.0, 9.0], [s * 3.0, 9.8], [0, 9.6]].map(([x, z]) => [x + s * 2.2, z]), 0.1), M.wgrey, 0, 0.0, 0);
    part(b, finGeo([[0, 4.8], [3.0, 7.6], [3.0, 8.6], [0, 8.8]], 0.14), M.wgrey, s * 1.55, 0.6, 0, 0, 0, -s * 0.1);
  }
  marks(b, 2.3, 0.1, -0.5, 0.9);
  bake(b);
  const wings = swingWings(root, 2.9, 0.2, -1.0, [[0, 0], [6.6, 2.0], [6.6, 2.9], [0, 3.4]], M.wgrey);
  return { root, wings, muz: mark(b, 'muzzle', -0.5, -0.3, -7), half: V3(9, 1.4, 10), cy: 0, eye: V3(0, 1.2, -5.0), nozzles: [[-1.75, -0.05, 9.7], [1.75, -0.05, 9.7]] };
}
function buildB52() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-24, 48, t => {
    const w = t < 0.1 ? lerp(0.6, 1.6, Math.sqrt(t / 0.1)) : t < 0.85 ? 1.65 : lerp(1.65, 0.6, (t - 0.85) / 0.15);
    const h = t < 0.1 ? lerp(0.7, 1.9, Math.sqrt(t / 0.1)) : t < 0.85 ? 1.9 : lerp(1.9, 0.9, (t - 0.85) / 0.15);
    return [w, h, t < 0.1 ? lerp(-0.4, 0, t / 0.1) : t > 0.85 ? lerp(0, 0.7, (t - 0.85) / 0.15) : 0];
  }, 22, 30), M.wolive));
  { const g = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.2, 0.95, 1.9); part(b, g, M.glass, 0, 1.3, -20.5); }
  for (const s of [-1, 1]) part(b, wingGeo([[0, -6], [s * 27, 8], [s * 27, 10.2], [0, 4]].map(([x, z]) => [x + s * 1.5, z]), 0.5), M.wolive, 0, 1.6, 0);
  for (const x of [-15.5, -8.5, 8.5, 15.5]) for (const d of [-0.55, 0.55]) tubeZ(b, 0.55, 4.2, M.wgrey, x + d, 0.4, x === -15.5 || x === 15.5 ? 4.6 : 0.8, 12);   // four pods of two engines
  part(b, wingGeo([[0, 18], [9, 23.5], [9, 25], [0, 24.5], [-9, 25], [-9, 23.5]], 0.3), M.wolive, 0, 2.4, 0);
  part(b, finGeo([[0, -6], [10.5, -1.5], [10.6, 1.2], [0, 1.4]], 0.35), M.wolive, 0, 2.2, 23);
  marks(b, 1.66, 0.3, 14, 1.6); part(b, BOX(0.05, 1.8, 1.8), M.mark, 0.2, 8, 23.4);
  part(b, BOX(2.4, 0.1, 12), M.black, 0, -1.95, -1);   // the bomb bay
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0, -2.2, 0), half: V3(28, 4, 25), cy: 0.5, eye: V3(0, 2, -20) };
}
function buildC130() {
  const m = buildAn12(true); return m;
}
function buildAH1() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-6.5, 13.5, t => {
    const w = t < 0.18 ? lerp(0.25, 0.5, Math.sqrt(t / 0.18)) : t < 0.45 ? 0.5 : lerp(0.5, 0.2, (t - 0.45) / 0.55);
    const h = t < 0.18 ? lerp(0.3, 0.95, Math.sqrt(t / 0.18)) : t < 0.45 ? 1.0 : lerp(1.0, 0.35, (t - 0.45) / 0.55);
    return [w, h, t < 0.45 ? 1.2 : lerp(1.2, 1.9, (t - 0.45) / 0.55)];
  }, 16, 24), M.wolive));
  const c = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.45, 0.55, 2.2); part(b, c, M.glass, 0, 2.1, -3.6);
  for (const s of [-1, 1]) { part(b, wingGeo([[0, -0.4], [s * 1.6, -0.2], [s * 1.6, 0.6], [0, 0.6]], 0.1), M.wolive, s * 0.4, 1.2, -0.6); tubeZ(b, 0.18, 1.4, M.wgrey, s * 1.5, 0.95, -0.6, 8); }
  part(b, finGeo([[0, 0], [1.6, 0.5], [1.7, 1.2], [0, 1.0]], 0.1), M.wolive, 0, 2.2, 6.4);
  for (const s of [-1, 1]) part(b, BOX(0.08, 0.08, 2.8), M.steel, s * 0.7, 0.15, -0.6);   // skids
  marks(b, 0.42, 1.4, 2.5, 0.6);
  bake(b);
  const rot = grp(root, 0, 3.0, -0.6); const main = rotorBlades(rot, 2, 6.8, 0.6);
  const tail = grp(root, 0.35, 2.6, 6.8); const tb = grp(tail); for (let i = 0; i < 2; i++) { const bl = part(tb, BOX(0.05, 1.3, 0.2), M.black, 0, 0, 0); bl.geometry.translate(0, 0.65, 0); bl.rotation.x = i * Math.PI; } bake(tb);
  return { root, rotor: main.r, disc: main.disc, tail: tb, half: V3(1.2, 1.4, 7), cy: 1.3, eye: V3(0, 2.2, -3.6), podL: mark(root, 'pl', -1.5, 0.95, -1.4), podR: mark(root, 'pr', 1.5, 0.95, -1.4) };
}
function buildUH1() {
  const root = new THREE.Group(), b = grp(root);
  b.add(new THREE.Mesh(loftGeo(-4.5, 7, t => {
    const w = t < 0.2 ? lerp(0.7, 1.15, Math.sqrt(t / 0.2)) : 1.2, h = t < 0.2 ? lerp(0.7, 1.05, Math.sqrt(t / 0.2)) : 1.1;
    return [w, h, 1.25];
  }, 16, 16), M.wolive));
  b.add(new THREE.Mesh(loftGeo(2.5, 8, t => [lerp(0.45, 0.18, t), lerp(0.5, 0.25, t), lerp(1.9, 2.1, t)], 10, 8), M.wolive));
  const c = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(1.05, 0.9, 1.0); c.rotateX(-0.6); part(b, c, M.glass, 0, 1.4, -4.2);
  part(b, finGeo([[0, 0], [1.4, 0.6], [1.5, 1.2], [0, 1.0]], 0.1), M.wolive, 0, 2.2, 10);
  for (const s of [-1, 1]) part(b, BOX(0.08, 0.08, 3.6), M.steel, s * 1.1, 0.05, -0.6);
  marks(b, 1.21, 1.3, 0.8, 0.7);
  bake(b);
  const rot = grp(root, 0, 3.0, -0.6); const main = rotorBlades(rot, 2, 7.2, 0.55);
  const tail = grp(root, 0.3, 2.4, 10.3); const tb = grp(tail); for (let i = 0; i < 2; i++) { const bl = part(tb, BOX(0.05, 1.3, 0.2), M.black, 0, 0, 0); bl.geometry.translate(0, 0.65, 0); bl.rotation.x = i * Math.PI; } bake(tb);
  return { root, rotor: main.r, disc: main.disc, tail: tb, half: V3(1.4, 1.4, 6), cy: 1.3, eye: V3(0, 2, -3.8) };
}

// the big jet transports for the paratroopers: Il-76 (Soviet side) and C-141 (mujahideen side): high swept wing, four jets, T-tail, rear ramp
function buildJetLifter(west = false) {
  const root = new THREE.Group(), b = grp(root), sk = west ? M.wtan : M.grey;
  b.add(new THREE.Mesh(loftGeo(-23, 46, t => {
    const w = t < 0.1 ? lerp(0.6, 2.2, Math.sqrt(t / 0.1)) : t < 0.7 ? 2.3 : lerp(2.3, 0.5, (t - 0.7) / 0.3);
    const h = t < 0.1 ? lerp(0.7, 2.4, Math.sqrt(t / 0.1)) : t < 0.7 ? 2.45 : lerp(2.45, 0.7, (t - 0.7) / 0.3);
    return [w, h, t < 0.7 ? 0 : lerp(0, 1.9, (t - 0.7) / 0.3)];
  }, 26, 28), sk));
  if (!west) { const n = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); n.scale(1.35, 1.15, 1.75); part(b, n, M.glass, 0, -0.8, -21.2); }   // the glazed navigator's nose of the Il-76
  else part(b, new THREE.ConeGeometry(1.2, 2.4, 14), M.black, 0, -0.2, -23.6, -Math.PI / 2);
  const c = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(1.5, 0.6, 2); part(b, c, M.glass, 0, 1.9, -19.5);
  for (const s of [-1, 1]) part(b, wingGeo([[0, -6], [s * 24, 4], [s * 24, 6.4], [0, 2.4]].map(([x, z]) => [x + s * 1.5, z]), 0.5), sk, 0, 2.4, 0);
  for (const x of [-15, -8, 8, 15]) { tubeZ(b, 0.85, 4.8, M.wgrey, x, 1.0, x === -15 || x === 15 ? 2.6 : -1.6, 14); tubeZ(b, 0.7, 0.3, M.black, x, 1.0, (x === -15 || x === 15 ? 2.6 : -1.6) - 2.45, 14); }
  part(b, finGeo([[0, -4.6], [8.4, 0.6], [8.6, 3.2], [0, 3.4]], 0.4), sk, 0, 2.4, 19.2);
  part(b, wingGeo([[0, 21], [8, 25], [8, 26.4], [0, 25.8], [-8, 26.4], [-8, 25]], 0.3), sk, 0, 11, 0);   // the T-tail on top of the fin
  const ins = west ? M.mark : M.star; part(b, BOX(0.05, 1.8, 1.8), ins, 0.25, 7, 22.4); part(b, BOX(0.05, 1.8, 1.8), ins, -0.25, 7, 22.4);
  part(b, BOX(1.8, 0.06, 6), M.black, 0, 0.1, 16.5, -0.3);   // the ramp
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0, 1.6, 24), half: V3(26, 4, 24), cy: 0.3, eye: V3(0, 2.2, -19.5) };
}

// ======================= WESTERN GROUND KIT (the mujahideen side) =======================
// M60A1 tank: a boxy hull, the long pointed cast turret, the 105 mm gun with its fume extractor
function buildM60() {
  const root = new THREE.Group(), hull = grp(root), O = M.wolive, D = M.black;
  hull.add(new THREE.Mesh(profileGeo([[3.4, 0.5], [3.1, 1.3], [1.6, 1.55], [-2.9, 1.5], [-3.4, 1.2], [-3.3, 0.5]], 2.2), O));
  part(hull, BOX(3.5, 0.06, 6.6), O, 0, 1.38, 0);   // fenders
  for (const s of [-1, 1]) {
    const x = s * 1.45;
    part(hull, BOX(0.6, 0.07, 6.2), M.track, x, 0.95, 0); part(hull, BOX(0.6, 0.07, 5.2), M.track, x, 0.04, 0);
    tubeX(hull, 0.4, 0.6, M.track, x, 0.5, -3.0); tubeX(hull, 0.4, 0.6, M.track, x, 0.5, 3.0);
    for (let i = 0; i < 6; i++) { tubeX(hull, 0.34, 0.5, M.rubber, x, 0.38, -2.4 + i * 0.95, 16); tubeX(hull, 0.27, 0.52, O, x, 0.38, -2.4 + i * 0.95, 14); tubeX(hull, 0.13, 0.54, D, x, 0.38, -2.4 + i * 0.95, 8); }
    for (let i = 0; i < 3; i++) tubeX(hull, 0.09, 0.5, D, x, 0.9, -1.8 + i * 1.8, 8);   // return rollers
    part(hull, BOX(0.5, 0.4, 2.2), O, s * 1.45, 1.6, 1.4);   // fender stowage boxes
  }
  part(hull, BOX(1.4, 0.15, 0.9), D, 0, 1.56, 2.6);   // engine grille
  part(hull, BOX(0.3, 0.2, 0.1), M.light, -1.2, 1.3, -3.3); part(hull, BOX(0.3, 0.2, 0.1), M.light, 1.2, 1.3, -3.3);
  bake(hull);
  const turret = grp(root, 0, 1.55, 0.3);
  part(turret, BOX(2.7, 0.75, 3.4), O, 0, 0.38, 0.4);
  part(turret, new THREE.ConeGeometry(1.0, 1.4, 4, 1), O, 0, 0.38, -1.95, -Math.PI / 2, Math.PI / 4).scale.set(1.3, 0.55, 1);   // the pointed nose
  part(turret, CYL(0.42, 0.48, 0.45, 16), O, 0.65, 0.95, 0.6);   // commander's cupola with the .50
  tubeZ(turret, 0.03, 1.1, D, 0.65, 1.25, 0.1, 6);
  part(turret, BOX(2.4, 0.5, 0.6), O, 0, 0.45, 2.3);   // bustle rack
  part(turret, BOX(0.8, 0.55, 0.5), D, 0, 0.6, -1.5);   // xenon searchlight box over the gun
  bake(turret);
  const gun = grp(turret, 0, 0.42, -2.3);
  part(gun, BOX(0.7, 0.5, 0.5), O, 0, 0, 0.1);
  tubeZ(gun, 0.085, 5.4, D, 0, 0, -2.7, 14, 0.1);
  tubeZ(gun, 0.15, 0.6, D, 0, 0, -2.4, 14);   // bore evacuator
  bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0, -5.45);
  return { root, turret, gun, muz, half: V3(1.8, 1.25, 3.5), cy: 1.2, eye: V3(0.65, 2.9, 0.9) };
}
// M113: the aluminium box with a ramp at the back and an M2 on the commander's hatch
function buildM113() {
  const root = new THREE.Group(), hull = grp(root), O = M.wolive, D = M.black;
  hull.add(new THREE.Mesh(profileGeo([[2.45, 0.45], [2.65, 1.25], [1.55, 1.9], [-2.4, 1.9], [-2.45, 0.45]], 2.65), O));
  for (const s of [-1, 1]) {
    const x = s * 1.32;
    part(hull, BOX(0.4, 0.06, 4.8), M.track, x, 0.82, 0); part(hull, BOX(0.4, 0.06, 4.1), M.track, x, 0.04, 0);
    tubeX(hull, 0.33, 0.4, M.track, x, 0.45, -2.4); tubeX(hull, 0.33, 0.4, M.track, x, 0.45, 2.3);
    for (let i = 0; i < 5; i++) { tubeX(hull, 0.32, 0.4, M.rubber, x, 0.36, -1.85 + i * 0.92, 16); tubeX(hull, 0.25, 0.42, O, x, 0.36, -1.85 + i * 0.92, 14); tubeX(hull, 0.11, 0.44, D, x, 0.36, -1.85 + i * 0.92, 8); }
  }
  part(hull, BOX(2.3, 1.2, 0.08), O, 0, 1.05, 2.46);   // the rear ramp
  part(hull, BOX(0.8, 1.0, 0.06), M.wgrey, -0.5, 1.1, 2.51);   // door in the ramp
  part(hull, BOX(1.3, 0.06, 1.3), O, 0.2, 1.93, 0.9);   // cargo hatch
  part(hull, BOX(2.0, 0.6, 0.06), O, 0, 1.2, -2.15, -0.9);   // trim vane on the nose
  part(hull, BOX(0.2, 0.15, 0.1), M.light, -0.95, 1.2, -2.5); part(hull, BOX(0.2, 0.15, 0.1), M.light, 0.95, 1.2, -2.5);
  bake(hull);
  const turret = grp(root, -0.55, 1.9, -0.6);
  part(turret, CYL(0.42, 0.45, 0.3, 14), O, 0, 0.15, 0);
  part(turret, BOX(0.9, 0.45, 0.06), O, 0, 0.5, -0.4);   // gun shield
  bake(turret);
  const gun = grp(turret, 0, 0.55, -0.1);
  part(gun, BOX(0.13, 0.17, 0.75), D, 0, 0, 0.15); tubeZ(gun, 0.03, 1.1, D, 0, 0.02, -0.7, 8); tubeZ(gun, 0.05, 0.6, D, 0, 0.02, -0.45, 8);
  bake(gun);
  const muz = mark(gun, 'muzzle', 0, 0.02, -1.3);
  return { root, turret, gun, muz, half: V3(1.4, 1.0, 2.6), cy: 1.0, eye: V3(-0.55, 2.7, -0.3) };
}
// "technical": a light pickup with a heavy machine gun bolted in the bed
function buildTech() {
  const root = new THREE.Group(), b = grp(root), P = M.pick, D = M.black, RB = (w, h, d, r) => { const g = sdBox(w, h, d, r); g.deleteAttribute('color'); return g; };
  part(b, BOX(1.72, 0.25, 4.8), D, 0, 0.62, 0);
  part(b, RB(1.75, 0.55, 1.62, 0.1), P, 0, 1.0, -1.6);   // bonnet
  part(b, RB(1.75, 0.95, 1.32, 0.1), P, 0, 1.2, -0.25);   // cab
  part(b, BOX(1.6, 0.5, 0.05), M.glass, 0, 1.45, -0.92, -0.3);
  for (const s of [-1, 1]) part(b, BOX(0.05, 0.4, 0.9), M.glass, s * 0.88, 1.45, -0.25);
  part(b, BOX(1.8, 0.1, 2.0), P, 0, 0.8, 1.45);   // the bed
  for (const s of [-1, 1]) part(b, RB(0.07, 0.47, 2.0, 0.03), P, s * 0.87, 1.05, 1.45);
  part(b, RB(1.8, 0.47, 0.07, 0.03), P, 0, 1.05, 2.43);
  part(b, BOX(1.6, 0.14, 0.1), M.steel, 0, 0.62, -2.45);
  part(b, BOX(0.25, 0.15, 0.06), M.light, -0.6, 1.05, -2.41); part(b, BOX(0.25, 0.15, 0.06), M.light, 0.6, 1.05, -2.41);
  wheels(b, [[-0.82, 0.38, -1.55], [0.82, 0.38, -1.55], [-0.82, 0.38, 1.4], [0.82, 0.38, 1.4]], 0.38, 0.26, M.rubber, M.wgrey);
  bake(b);
  const turret = grp(root, 0, 1.0, 1.5);
  part(turret, CYL(0.05, 0.08, 0.7, 8), M.steel, 0, 0.35, 0); bake(turret);
  const gun = grp(turret, 0, 0.75, 0);
  part(gun, BOX(0.13, 0.17, 0.75), D, 0, 0, 0.15); tubeZ(gun, 0.03, 1.1, D, 0, 0.02, -0.7, 8); tubeZ(gun, 0.05, 0.6, D, 0, 0.02, -0.45, 8);
  part(gun, BOX(0.25, 0.1, 0.08), D, 0, -0.05, 0.55);
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0.02, -1.3), half: V3(0.95, 1.0, 2.5), cy: 0.9, eye: V3(-0.4, 1.6, -0.2) };
}
// M151 jeep: open top, flat bonnet, a spare wheel on the back
function buildJeep() {
  const root = new THREE.Group(), b = grp(root), O = M.wolive;
  part(b, BOX(1.6, 0.6, 3.3), O, 0, 0.8, 0);
  part(b, BOX(1.5, 0.2, 1.1), O, 0, 1.15, -1.05);
  part(b, BOX(1.5, 0.45, 0.05), M.glass, 0, 1.45, -0.45, -0.15);
  part(b, BOX(1.55, 0.05, 0.05), M.steel, 0, 1.68, -0.45);
  for (const s of [-1, 1]) part(b, BOX(0.5, 0.35, 0.5), M.black, s * 0.4, 1.25, 0.3);   // seats
  part(b, BOX(1.3, 0.1, 0.1), M.steel, 0, 0.6, -1.7);
  wheels(b, [[-0.72, 0.38, -1.05], [0.72, 0.38, -1.05], [-0.72, 0.38, 1.05], [0.72, 0.38, 1.05]], 0.38, 0.26, M.rubber, O);
  tubeX(b, 0.34, 0.24, M.rubber, 0, 1.05, 1.75, 14);
  part(b, CYL(0.02, 0.02, 2.2, 5), M.black, 0.7, 2.0, 1.4);   // whip aerial
  bake(b);
  return { root, half: V3(0.85, 0.9, 1.75), cy: 0.9, eye: V3(-0.4, 1.6, 0.3) };
}
// M2 Browning on its low tripod
function buildM2() {
  const root = new THREE.Group(), b = grp(root), D = M.black;
  for (const [x, z, rx, rz] of [[0, -0.45, -0.7, 0], [-0.4, 0.35, 0.45, 0.55], [0.4, 0.35, 0.45, -0.55]]) part(b, CYL(0.025, 0.025, 1.05, 6), M.steel, x, 0.35, z, rx, 0, rz);
  part(b, CYL(0.05, 0.05, 0.3, 8), M.steel, 0, 0.75, 0);
  for (let i = 0; i < 4; i++) part(b, BOX(0.6, 0.3, 0.3), M.wtan, -0.9 + (i % 2) * 0.05, 0.15 + Math.floor(i / 2) * 0.3, 0.6 - (i % 2) * 0.3);   // sandbags
  bake(b);
  const turret = grp(root, 0, 0.95, 0); const gun = grp(turret);
  part(gun, BOX(0.16, 0.2, 0.85), D, 0, 0, 0.15); tubeZ(gun, 0.03, 1.15, D, 0, 0.02, -0.75, 8); tubeZ(gun, 0.055, 0.7, D, 0, 0.02, -0.5, 10);
  part(gun, BOX(0.22, 0.2, 0.25), M.wolive, -0.18, -0.05, 0.05);   // ammo can
  part(gun, BOX(0.28, 0.1, 0.08), D, 0, -0.02, 0.6);   // spade grips
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0.02, -1.35), half: V3(0.6, 0.6, 0.9), cy: 0.6, eye: V3(0, 1.2, 1.0) };
}
// M167 Vulcan: the six-barrel 20 mm gun and its radar dish on a two-wheel trailer
function buildVulcan() {
  const root = new THREE.Group(), b = grp(root), O = M.wolive, D = M.black;
  part(b, BOX(1.9, 0.3, 2.2), O, 0, 0.55, 0);
  for (const s of [-1, 1]) { tubeX(b, 0.4, 0.25, M.rubber, s * 1.05, 0.4, 0.3, 14); part(b, BOX(0.1, 0.08, 1.8), O, s * 0.7, 0.35, -1.2, 0, 0, 0); }
  part(b, CYL(0.6, 0.65, 0.3, 16), O, 0, 0.85, 0);
  bake(b);
  const turret = grp(root, 0, 1.0, 0);
  part(turret, BOX(1.0, 0.6, 1.0), O, 0, 0.3, 0.15);
  part(turret, BOX(0.5, 0.08, 0.4), D, 0.5, 0.45, 0.75);   // gunner's seat
  part(turret, CYL(0.25, 0.25, 0.04, 16), M.wgrey, -0.55, 1.1, 0.2, Math.PI / 2 - 0.2);   // range radar dish
  part(turret, CYL(0.03, 0.03, 0.5, 6), M.steel, -0.55, 0.8, 0.25);
  bake(turret);
  const gun = grp(turret, 0, 0.7, -0.1);
  part(gun, BOX(0.4, 0.35, 0.9), O, 0, 0, 0.2);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; tubeZ(gun, 0.025, 1.8, D, Math.cos(a) * 0.09, Math.sin(a) * 0.09, -1.1, 6); }
  part(gun, CYL(0.13, 0.13, 0.05, 12), D, 0, 0, -1.9, Math.PI / 2);
  part(gun, BOX(0.5, 0.3, 0.4), M.wolive, 0.4, -0.05, 0.3);   // the drum
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0, -2.0), half: V3(1.0, 0.8, 1.3), cy: 0.8, eye: V3(0.5, 1.9, 0.9) };
}
// Carl Gustaf M2: the fat recoilless tube with its venturi at the back, held on the shoulder
function buildViewCG() {
  const g = new THREE.Group(), w = grp(g), O = smat(0x4a5236, 0.6), K = smat(0x222221, 0.5);
  tubeZ(w, 0.055, 1.05, O, 0, 0, 0, 14);
  tubeZ(w, 0.08, 0.2, K, 0, 0, 0.56, 14, 0.055);   // venturi
  tubeZ(w, 0.065, 0.06, K, 0, 0, -0.5, 14);
  part(w, BOX(0.03, 0.1, 0.04), K, 0, -0.08, 0.05); part(w, BOX(0.03, 0.09, 0.04), K, 0, -0.08, -0.2);
  part(w, BOX(0.04, 0.06, 0.1), K, -0.075, 0.04, -0.12);   // the sight on the left
  part(w, BOX(0.05, 0.04, 0.22), smat(0x3a3a36, 0.8), 0, 0.06, 0.2);   // shoulder pad
  const head = grp(w, 0, 0, -0.48); part(head, CYL(0.045, 0.045, 0.04, 12), smat(0x6b6a3a), 0, 0, 0, Math.PI / 2); bake(head); head.userData.keep = true;
  bake(w);
  return { g, w, head, muz: mark(w, 'muzzle', 0, 0, -0.55) };
}
// MiG-15 and F-86 Sabre: the early swept-wing jet fighters, round nose intake, bubble canopy, silver
function buildSweptJet(west) {
  const root = new THREE.Group(), b = grp(root), S = M.silver;
  b.add(new THREE.Mesh(loftGeo(-5, 10.4, t => { const w = t < 0.35 ? lerp(0.56, 0.74, t / 0.35) : lerp(0.74, 0.36, (t - 0.35) / 0.65); return [w, w * (west ? 0.95 : 1.05), 0]; }, 18, 20), S));
  tubeZ(b, 0.5, 0.12, M.black, 0, 0, -5.02, 16);   // nose intake
  if (!west) part(b, BOX(0.12, 0.3, 0.05), M.steel, 0, 0, -5.0);   // the splitter in the MiG's intake
  const c = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(0.42, 0.5, 1.2); part(b, c, M.glass, 0, 0.55, west ? -2.6 : -2.1);
  const wy = west ? -0.35 : -0.05;
  part(b, wingGeo([[0.5, -1.3], [5.2, 1.9], [5.2, 2.7], [0.5, 1.4], [-0.5, 1.4], [-5.2, 2.7], [-5.2, 1.9], [-0.5, -1.3]], 0.14), S, 0, wy, 0);
  if (!west) for (const s of [-1, 1]) part(b, BOX(0.04, 0.16, 1.8), S, s * 2.6, wy + 0.1, 0.9, 0, s * -0.5);   // wing fences
  part(b, finGeo([[0, 2.9], [2.3, 4.6], [2.3, 5.3], [0, 5.25]], 0.12), S, 0, 0.45, 0);
  const ty = west ? 0.2 : 2.2;   // the MiG's tailplane sits high on the fin, the Sabre's on the fuselage
  part(b, wingGeo([[0, 3.9], [1.9, 5.0], [1.9, 5.5], [0, 5.4], [-1.9, 5.5], [-1.9, 5.0]], 0.08), S, 0, ty, 0);
  tubeZ(b, 0.33, 0.3, M.black, 0, 0, 5.3, 14);
  if (west) { marks(b, 0.62, 0, 1.6, 0.6); part(b, BOX(0.03, 0.5, 0.5), M.mark, 0.08, 1.9, 4.7); }
  else { part(b, BOX(0.03, 0.55, 0.55), M.star, 0.08, 1.7, 4.6); part(b, BOX(0.03, 0.55, 0.55), M.star, -0.08, 1.7, 4.6); }
  bake(b);
  return { root, muz: mark(b, 'muzzle', 0, -0.4, -4.6), half: V3(5.2, 1, 5.4), cy: 0, eye: V3(0, 1.05, west ? -2.6 : -2.1) };
}
const buildMiG15 = () => buildSweptJet(false), buildF86 = () => buildSweptJet(true);

// ======================= ARTILLERY =======================
// BM-21 "Grad" (the Katyusha of this war): a Ural truck with forty tubes that rise over the cab
function buildGrad() {
  const root = new THREE.Group(), b = grp(root), G = M.green, D = M.greenD;
  part(b, BOX(2.0, 0.3, 7.0), M.black, 0, 0.95, 0.2);
  part(b, BOX(2.0, 0.9, 1.4), G, 0, 1.6, -2.95);   // bonnet
  part(b, BOX(2.4, 1.3, 1.6), G, 0, 2.1, -1.65);   // cab
  part(b, BOX(2.1, 0.6, 0.05), M.glass, 0, 2.35, -2.46, -0.12);
  part(b, BOX(2.3, 0.2, 0.15), M.steel, 0, 0.95, -3.7);
  part(b, BOX(2.4, 0.4, 4.2), D, 0, 1.3, 1.6);   // the launcher bed
  part(b, BOX(0.25, 0.2, 0.08), M.light, -0.75, 1.6, -3.66); part(b, BOX(0.25, 0.2, 0.08), M.light, 0.75, 1.6, -3.66);
  wheels(b, [[-1.0, 0.6, -2.6], [1.0, 0.6, -2.6], [-1.0, 0.6, 1.0], [1.0, 0.6, 1.0], [-1.0, 0.6, 2.5], [1.0, 0.6, 2.5]], 0.6, 0.45);
  bake(b);
  const turret = grp(root, 0, 1.6, 2.2);
  part(turret, CYL(0.7, 0.8, 0.3, 14), D, 0, 0.1, 0); bake(turret);
  const gun = grp(turret, 0, 0.6, 0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) tubeZ(gun, 0.07, 3.0, G, -0.9 + c * 0.2, r * 0.17, -1.0, 8);
  part(gun, BOX(2.2, 0.08, 0.3), D, 0, -0.12, 0.2); part(gun, BOX(2.2, 0.08, 0.3), D, 0, -0.12, -2.0);
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0.25, -2.6), half: V3(1.25, 1.6, 3.7), cy: 1.6, eye: V3(-0.5, 2.9, -1.6) };
}
// M270 MLRS: a tracked carrier with a box of twelve rockets
function buildMLRS() {
  const root = new THREE.Group(), hull = grp(root), O = M.wolive, D = M.black;
  part(hull, BOX(2.9, 1.0, 6.8), O, 0, 1.0, 0);
  part(hull, BOX(2.8, 1.2, 1.8), O, 0, 2.0, -2.4);   // armoured cab
  part(hull, BOX(2.4, 0.5, 0.05), M.glass, 0, 2.2, -3.31);
  for (const s of [-1, 1]) {
    const x = s * 1.35;
    part(hull, BOX(0.45, 0.06, 6.6), M.track, x, 0.85, 0); part(hull, BOX(0.45, 0.06, 6.0), M.track, x, 0.04, 0);
    for (let i = 0; i < 6; i++) { tubeX(hull, 0.33, 0.45, M.rubber, x, 0.38, -2.6 + i * 1.05, 16); tubeX(hull, 0.26, 0.47, O, x, 0.38, -2.6 + i * 1.05, 14); tubeX(hull, 0.12, 0.5, D, x, 0.38, -2.6 + i * 1.05, 8); }
  }
  bake(hull);
  const turret = grp(root, 0, 1.55, 1.2);
  part(turret, BOX(2.4, 0.3, 2.4), O, 0, 0.15, 0); bake(turret);
  const gun = grp(turret, 0, 0.5, 0.9);
  part(gun, BOX(2.5, 1.0, 4.4), O, 0, 0.45, -1.3);
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) part(gun, CYL(0.17, 0.17, 0.05, 10), D, s * 0.6 + (c - 1) * 0.36, 0.25 + r * 0.42, -3.52, Math.PI / 2);
  bake(gun);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0.45, -3.6), half: V3(1.5, 1.6, 3.4), cy: 1.3, eye: V3(-0.6, 3.0, -2.4) };
}
// a light mortar: base plate, bipod, the tube; a few boxes of bombs beside it
function buildMortar(west) {
  const root = new THREE.Group(), b = grp(root), C = west ? M.wolive : M.green;
  part(b, CYL(0.32, 0.36, 0.06, 12), M.steel, 0, 0.03, 0.35);
  for (let i = 0; i < 3; i++) part(b, BOX(0.45, 0.3, 0.3), C, 0.8, 0.15 + i * 0.001, -0.2 + i * 0.35);
  bake(b);
  const turret = grp(root, 0, 0.1, 0.35); const gun = grp(turret);
  tubeZ(gun, 0.05, 1.25, C, 0, 0, -0.62, 10); tubeZ(gun, 0.06, 0.1, M.steel, 0, 0, -1.22, 10);
  bake(gun);
  const bip = grp(turret, 0, 0, -0.55); for (const s of [-1, 1]) part(bip, CYL(0.015, 0.015, 0.75, 5), M.steel, s * 0.22, 0.32, 0, 0, 0, s * 0.35); bake(bip);
  return { root, turret, gun, muz: mark(gun, 'muzzle', 0, 0, -1.3), half: V3(0.6, 0.6, 0.7), cy: 0.5, eye: V3(0, 1.6, 1.4) };
}

// ======================= COCKPITS =======================
// seen in the first-person view: built around the eye point, the camera looks along -Z
let GAUGE_TEX = null;
function gaugeTex() {
  if (GAUGE_TEX) return GAUGE_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#0d0f0e'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
  x.strokeStyle = '#9a9a92'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.stroke();
  x.strokeStyle = '#e8e8dc'; x.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i * Math.PI * 0.15, r1 = i % 2 ? 46 : 40; x.beginPath(); x.moveTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); x.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); x.stroke(); }
  x.strokeStyle = '#f2f2e6'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(-0.6) * 44, 64 + Math.sin(-0.6) * 44); x.stroke();
  x.fillStyle = '#ddd'; x.beginPath(); x.arc(64, 64, 5, 0, 7); x.fill();
  GAUGE_TEX = new THREE.CanvasTexture(c); return GAUGE_TEX;
}
// a bar between two points
function barTo(par, a, b, t, mat) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), m = new THREE.Mesh(BOX(t, t, L), mat);
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.lookAt(m.position.clone().add(d)); par.add(m); return m;
}
function gauges(par, list, r = 0.045) {
  const mat = new THREE.MeshBasicMaterial({ map: gaugeTex() }), geo = new THREE.CircleGeometry(r, 24);
  for (const [x, y] of list) { const g = new THREE.Mesh(geo, mat); g.position.set(x, y, 0.032); par.add(g); }
}
// a crew seat behind the eye at (x, z): pan, leaning back, headrest; the ejection seat has its yellow handle and side rails
function cockSeat(g, x, z, west, eject) {
  const seatM = smat(west ? 0x2e3134 : 0x3b4a3e, 0.9), cushion = smat(west ? 0x4a3b2c : 0x5a5040, 0.95);
  const seat = grp(g, x, 0, z); seat.rotation.x = -0.18;
  part(seat, BOX(0.52, 0.95, 0.1), seatM, 0, -0.38, 0.02);
  part(seat, BOX(0.44, 0.7, 0.06), cushion, 0, -0.42, -0.05);
  part(seat, BOX(0.38, 0.28, 0.16), seatM, 0, 0.2, 0.03);                     // the headrest
  part(seat, BOX(0.3, 0.2, 0.04), cushion, 0, 0.18, -0.06);
  if (eject) {
    for (const s of [-1, 1]) part(seat, BOX(0.05, 1.15, 0.14), seatM, s * 0.28, -0.3, 0.02);   // the seat rails
    part(seat, BOX(0.22, 0.05, 0.05), smat(0xd8b21e, 0.6), 0, 0.37, -0.02);   // the face-blind handle on top
    for (const s of [-1, 1]) part(seat, BOX(0.03, 0.05, 0.05), smat(0x1c1d1e), s * 0.09, 0.37, -0.02);
  } else for (const s of [-1, 1]) part(g, BOX(0.06, 0.06, 0.4), seatM, x + s * 0.3, -0.62, z - 0.2);   // armrests
  part(g, BOX(0.52, 0.1, 0.48), seatM, x, -0.82, z - 0.22);                   // the seat pan
  return seat;
}
// cyclic between the knees, collective at the left hand, pedals: the helicopter pilot's controls at (x, z of the seat)
function heliControls(g, x, z, dark) {
  barTo(g, [x, -1.0, z - 0.55], [x, -0.58, z - 0.6], 0.03, dark); part(g, BOX(0.05, 0.12, 0.05), dark, x, -0.53, z - 0.6);
  barTo(g, [x - 0.36, -0.8, z - 0.1], [x - 0.33, -0.62, z - 0.55], 0.03, dark); part(g, BOX(0.07, 0.06, 0.1), dark, x - 0.33, -0.6, z - 0.58);
  for (const s of [-1, 1]) part(g, BOX(0.1, 0.03, 0.2), dark, x + s * 0.15, -0.98, z - 1.05);
}
// a window frame: bars joining the points in turn
const frameBars = (g, pts, r, m, closed) => { for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) barTo(g, pts[i], pts[(i + 1) % pts.length], r, m); };
const paneGlass = (g, w, h, x, y, z, ry = 0, rx = 0) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xcfe0e8, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }));
  p.position.set(x, y, z); p.rotation.set(rx, ry, 0, 'YXZ'); g.add(p); return p;
};
// the gunship pilot's narrow seat under flat armoured panes (Mi-24, AH-1)
function buildGunshipCockpit(west) {
  const g = new THREE.Group();
  const panelM = smat(west ? 0x2b2e30 : 0x3f6a68, 0.8), dark = smat(0x1c1d1e, 0.85), frame = smat(west ? 0x4f5a44 : 0x5f6a4e, 0.6), tub = smat(west ? 0x3a3d3f : 0x4f6f6c, 0.85), skin = smat(west ? 0x4f5a44 : 0x6b7458, 0.7);
  const panel = grp(g, 0, -0.4, -0.72); panel.rotation.x = -0.35;
  part(panel, BOX(0.72, 0.3, 0.06), panelM, 0, 0, 0);
  gauges(panel, [[-0.25, 0.06], [-0.12, 0.06], [0.12, 0.06], [0.25, 0.06], [-0.25, -0.07], [0, -0.04], [0.25, -0.07]]);
  part(g, BOX(0.76, 0.06, 0.26), dark, 0, -0.22, -0.72);                      // the glare shield
  part(g, BOX(0.18, 0.12, 0.08), dark, 0, -0.14, -0.66);                      // the gun sight
  part(g, BOX(0.84, 0.04, 1.8), tub, 0, -1.05, -0.2);                         // the floor
  for (const s of [-1, 1]) {
    part(g, BOX(0.05, 0.6, 1.6), tub, s * 0.43, -0.58, -0.1);                 // the sides up to the window line
    part(g, BOX(0.16, 0.1, 0.7), panelM, s * 0.33, -0.55, -0.05);             // side consoles
    frameBars(g, [[s * 0.4, -0.26, -0.82], [s * 0.3, 0.3, -0.42], [s * 0.3, 0.34, 0.45], [s * 0.43, -0.28, 0.6]], 0.03, frame);   // the windscreen post, the roof rail, the rear post
    barTo(g, [s * 0.43, -0.28, -0.82], [s * 0.43, -0.28, 0.6], 0.03, frame);   // the sill
    barTo(g, [s * 0.36, 0.0, -0.62], [s * 0.37, 0.02, 0.52], 0.02, frame);   // the side pane split
    paneGlass(g, 1.1, 0.55, s * 0.37, 0.03, -0.0, s * Math.PI / 2);
  }
  frameBars(g, [[-0.4, -0.26, -0.82], [0.4, -0.26, -0.82]], 0.03, frame);
  frameBars(g, [[-0.3, 0.3, -0.42], [0.3, 0.3, -0.42]], 0.035, frame);       // the windscreen top
  paneGlass(g, 0.7, 0.65, 0, 0.02, -0.62, 0, 0.62);
  part(g, BOX(0.62, 0.05, 0.9), skin, 0, 0.36, 0.05);                         // the roof over the head
  cockSeat(g, 0, 0.35, west, false);
  heliControls(g, 0, 0.35, dark);
  part(g, BOX(0.9, 1.45, 0.06), dark, 0, -0.32, 0.66);                        // the armoured bulkhead behind
  part(g, BOX(1.1, 0.7, 2.6), skin, 0, 0.25, 2.0);                            // the engine deck behind the cockpit
  return g;
}
// side-by-side crew stations under a wide glazed nose: helicopters (cyclic and collective) and transports (yokes and throttles)
// the eye sits in the left seat; the right seat is the co-pilot's
function buildCrewCockpit(o) {
  const g = new THREE.Group(), west = o.west, XC = o.w / 2 - 0.55, HW = o.w / 2;
  const panelM = smat(west ? 0x2b2e30 : 0x3f6a68, 0.8), dark = smat(0x1c1d1e, 0.85), frame = smat(o.frame || 0x5f6a4e, 0.6), tub = smat(west ? 0x3a3d3f : 0x4f6f6c, 0.85), wall = smat(o.wall || 0x8a9088, 0.8);
  const panel = grp(g, XC, -0.42, -0.85); panel.rotation.x = -0.25;
  part(panel, BOX(o.w - 0.3, 0.36, 0.06), panelM, 0, 0, 0);
  const gp = []; for (const sx of [-XC, XC]) for (const [dx, dy] of [[-0.2, 0.08], [-0.07, 0.08], [0.07, 0.08], [0.2, 0.08], [-0.13, -0.07], [0.0, -0.07], [0.13, -0.07]]) gp.push([sx + dx, dy]);   // a set in front of each pilot
  gauges(panel, gp, 0.04);
  gauges(panel, [[0, 0.06], [0, -0.08]], 0.045);                              // the middle: engines
  part(g, BOX(o.w - 0.2, 0.06, 0.3), dark, XC, -0.22, -0.86);                 // the glare shield
  part(g, BOX(o.w, 0.04, 2.6), tub, XC, -1.05, 0.2);                          // the floor
  // the pedestal between the seats; a transport has its throttle levers on top
  part(g, BOX(0.34, 0.4, 0.9), panelM, XC, -0.85, -0.35);
  if (!o.heli) for (let i = 0; i < 4; i++) { const x = XC - 0.12 + i * 0.08; barTo(g, [x, -0.65, -0.45], [x, -0.48, -0.5], 0.012, dark); part(g, BOX(0.04, 0.03, 0.03), smat(0xa8a8a0, 0.5), x, -0.47, -0.5); }
  for (const s of [-1, 1]) {
    const x = XC + s * HW;
    part(g, BOX(0.06, 0.62, 2.4), wall, x, -0.74, 0.1);                       // the walls up to the window line
    barTo(g, [x, -0.42, -1.0], [x, -0.42, 1.2], 0.035, frame);                // the window sill
    barTo(g, [XC + s * (HW - 0.15), -0.3, -1.02], [XC + s * (HW - 0.05), 0.5, -0.6], 0.04, frame);   // the corner posts
    barTo(g, [x, 0.5, -0.6], [x, 0.52, 1.2], 0.035, frame);                   // the roof rail
    for (const z of o.posts || [0.15]) barTo(g, [x, -0.42, z], [x, 0.51, z], 0.035, frame);   // the side window posts
    paneGlass(g, 2.2, 0.9, x, 0.05, 0.1, Math.PI / 2);
  }
  // the windscreen: posts across the front, a top bar, (helicopters) chin windows under the panel
  const nP = o.panes || 2;
  for (let i = 1; i < nP; i++) { const x = XC - HW + 0.15 + (o.w - 0.3) * i / nP; barTo(g, [x, -0.3, -1.02], [x, 0.5, -0.6], 0.035, frame); }
  barTo(g, [XC - HW + 0.15, -0.3, -1.02], [XC + HW - 0.15, -0.3, -1.02], 0.03, frame);
  barTo(g, [XC - HW, 0.5, -0.6], [XC + HW, 0.5, -0.6], 0.04, frame);
  paneGlass(g, o.w - 0.3, 0.85, XC, 0.1, -0.81, 0, 0.48);
  part(g, BOX(o.w, 0.05, 1.8), wall, XC, 0.53, 0.3);                           // the roof
  part(g, BOX(0.55, 0.08, 0.9), panelM, XC, 0.47, -0.1);                      // the overhead switch panel
  gauges({ add: m => { m.position.set(XC + m.position.x, 0.425, -0.1 - m.position.y); m.rotation.x = Math.PI / 2; g.add(m); } }, [[-0.15, 0.2], [0, 0.2], [0.15, 0.2], [-0.15, -0.2], [0.15, -0.2]], 0.03);   // dials on the overhead panel, facing down
  for (const x of [0, XC * 2]) {
    cockSeat(g, x, 0.3, west, false);
    if (o.heli) heliControls(g, x, 0.3, dark);
    else {   // the yoke on its column
      barTo(g, [x, -1.0, -0.78], [x, -0.5, -0.62], 0.035, dark);
      const y = grp(g, x, -0.48, -0.6); y.rotation.x = -0.3;
      part(y, BOX(0.34, 0.04, 0.04), dark, 0, 0, 0); for (const s of [-1, 1]) part(y, BOX(0.04, 0.12, 0.05), dark, s * 0.17, 0.05, 0);
      for (const s of [-1, 1]) part(g, BOX(0.1, 0.03, 0.22), dark, x + s * 0.15, -0.98, -0.95);   // the rudder pedals
    }
  }
  // the bulkhead behind with a doorway into the cabin or the cargo hold
  const bz = o.back || 1.2;
  for (const s of [-1, 1]) part(g, BOX(HW - 0.4, 1.6, 0.06), wall, XC + s * (HW + 0.4) / 2, -0.25, bz);
  part(g, BOX(0.8, 0.35, 0.06), wall, XC, 0.37, bz);
  if (o.engineer) { part(g, BOX(0.06, 0.6, 0.8), panelM, XC + HW - 0.05, -0.1, bz - 0.5); gauges({ add: m => { m.position.set(XC + HW - 0.09, -0.05 + m.position.y, bz - 0.5 + m.position.x); m.rotation.y = -Math.PI / 2; g.add(m); } }, [[-0.2, 0.1], [0, 0.1], [0.2, 0.1], [-0.2, -0.1], [0, -0.1], [0.2, -0.1]], 0.035); }   // the flight engineer's panel
  const hold = smat(0x2a2c28, 0.95);                                          // through the door: the dim hold
  part(g, BOX(0.06, 1.6, 2.5), hold, XC - 0.42, -0.25, bz + 1.25); part(g, BOX(0.06, 1.6, 2.5), hold, XC + 0.42, -0.25, bz + 1.25);
  part(g, BOX(0.9, 0.06, 2.5), hold, XC, 0.55, bz + 1.25); part(g, BOX(0.9, 1.6, 0.06), smat(0x161714, 1), XC, -0.25, bz + 2.5);
  return g;
}
function buildJetCockpit(west) {
  const g = new THREE.Group();
  const panelM = smat(west ? 0x2b2e30 : 0x3f6a68, 0.8), dark = smat(0x1c1d1e, 0.85), frame = smat(west ? 0x55585a : 0x6b7470, 0.6), tub = smat(west ? 0x3a3d3f : 0x4f6f6c, 0.85);
  const panel = grp(g, 0, -0.34, -0.78); panel.rotation.x = -0.28;
  part(panel, BOX(0.86, 0.34, 0.06), panelM, 0, 0, 0);
  gauges(panel, [[-0.3, 0.08], [-0.19, 0.08], [0.19, 0.08], [0.3, 0.08], [-0.3, -0.06], [-0.19, -0.06], [0.19, -0.06], [0.3, -0.06], [0.0, -0.1]]);
  part(panel, BOX(0.24, 0.16, 0.02), smat(0x0c1210, 0.4), 0, 0.06, 0.035);   // the radar scope
  part(g, BOX(0.9, 0.06, 0.3), dark, 0, -0.15, -0.78);                       // the glare shield
  for (const s of [-1, 1]) {
    part(g, BOX(0.2, 0.1, 0.8), panelM, s * 0.36, -0.5, -0.25);               // side consoles
    part(g, BOX(0.05, 0.45, 1.3), tub, s * 0.47, -0.4, -0.3);                 // the cockpit sills
    part(g, BOX(0.06, 0.05, 0.12), dark, s * 0.36, -0.43, -0.1);              // throttle / switches
    barTo(g, [s * 0.34, -0.14, -0.86], [s * 0.24, 0.2, -0.46], 0.035, frame); // windscreen posts
    barTo(g, [s * 0.24, 0.2, -0.46], [s * 0.26, 0.28, 0.1], 0.03, frame);    // canopy rails
  }
  barTo(g, [-0.24, 0.2, -0.46], [0.24, 0.2, -0.46], 0.03, frame);            // the windscreen top
  barTo(g, [-0.26, 0.28, 0.0], [0.26, 0.28, 0.0], 0.03, frame);              // the canopy bow
  barTo(g, [0, -0.85, -0.35], [0, -0.45, -0.32], 0.035, dark);               // the stick
  part(g, BOX(0.06, 0.09, 0.05), dark, 0, -0.42, -0.32);
  // the head-up display: a tilted glass with a green sight
  const hc = document.createElement('canvas'); hc.width = hc.height = 128; const x = hc.getContext('2d');
  x.strokeStyle = '#7dff9a'; x.lineWidth = 3; x.beginPath(); x.arc(64, 64, 34, 0, 7); x.stroke(); x.beginPath(); x.moveTo(64, 56); x.lineTo(64, 72); x.moveTo(56, 64); x.lineTo(72, 64);
  for (let i = -2; i <= 2; i++) if (i) { x.moveTo(20, 64 + i * 22); x.lineTo(40, 64 + i * 22); x.moveTo(88, 64 + i * 22); x.lineTo(108, 64 + i * 22); } x.stroke();
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  hud.position.set(0, -0.02, -0.6); g.add(hud);
  part(g, BOX(0.12, 0.08, 0.1), dark, 0, -0.14, -0.62);                     // the HUD projector
  // behind the pilot: the ejection seat, the bulkhead, the rear of the canopy and the spine of the fuselage
  const skinM = smat(west ? 0x7d858b : 0x9aa39c, 0.55);
  cockSeat(g, 0, 0.3, west, true);
  part(g, BOX(0.98, 1.15, 0.06), dark, 0, -0.42, 0.62);                       // the bulkhead behind the seat
  for (const s of [-1, 1]) {
    part(g, BOX(0.05, 0.45, 0.8), tub, s * 0.47, -0.4, 0.75);                 // the sills run on back
    barTo(g, [s * 0.26, 0.28, 0.1], [s * 0.2, 0.12, 0.85], 0.03, frame);      // the canopy rails down to the spine
    part(g, BOX(0.24, 0.07, 2.6), skinM, s * 0.33, -0.2, 2.0);                // the fuselage top beside the spine
  }
  barTo(g, [-0.2, 0.12, 0.85], [0.2, 0.12, 0.85], 0.03, frame);              // the rear canopy arch
  part(g, BOX(0.44, 0.3, 2.6), skinM, 0, -0.02, 2.05);                        // the spine running back to the tail
  part(g, BOX(0.42, 0.04, 2.6), smat(west ? 0x6a7176 : 0x88918a, 0.55), 0, 0.14, 2.05);
  return g;
}
function buildUAZCabin() {
  // the eye sits on the driver's seat, 0.4 m left of the middle
  const g = new THREE.Group(), cx = 0.4;
  const body = smat(0x4b5a36, 0.75), dark = smat(0x1e1f1c, 0.85), tarp = smat(0x6d6845, 0.95), steel = smat(0x6e6e66, 0.5);
  part(g, BOX(1.62, 0.26, 0.32), body, cx, -0.52, -0.78);                     // the dashboard
  part(g, BOX(1.62, 0.05, 0.12), dark, cx, -0.38, -0.86);                     // its padded top
  gauges({ add: o => { o.position.add(V3(0, -0.5, -0.61)); g.add(o); } }, [[-0.07, 0], [0.07, 0]], 0.042);
  gauges({ add: o => { o.position.add(V3(cx + 0.1, -0.52, -0.61)); g.add(o); } }, [[0, 0]], 0.03);
  const wheel = grp(g, 0, -0.42, -0.5); wheel.rotation.x = -1.05;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 8, 28), dark); wheel.add(rim);
  for (const a of [0, 2.1, 4.2]) barTo(wheel, [0, 0, 0], [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0], 0.018, dark);
  barTo(g, [0, -0.42, -0.5], [0, -0.75, -0.85], 0.04, dark);                  // the column
  barTo(g, [cx - 0.05, -0.9, -0.3], [cx - 0.12, -0.6, -0.28], 0.025, steel);  // the gear lever
  for (const s of [-1, 1]) {
    const x = cx + s * 0.86;
    barTo(g, [x, -0.38, -0.86], [x, 0.14, -0.84], 0.05, body);                // windscreen pillars
    part(g, BOX(0.05, 0.62, 1.4), body, x, -0.7, -0.15);                      // the doors
    part(g, BOX(0.06, 0.42, 1.0), tarp, x, 0.06, 0.75);                       // the tarp sides behind the doors
  }
  barTo(g, [cx - 0.86, 0.14, -0.84], [cx + 0.86, 0.14, -0.84], 0.06, body);   // the windscreen frame top
  barTo(g, [cx - 0.86, -0.36, -0.86], [cx + 0.86, -0.36, -0.86], 0.04, body);
  part(g, BOX(1.75, 0.04, 2.4), tarp, cx, 0.27, 0.35);                        // the soft top
  for (const z of [-0.2, 0.6, 1.3]) barTo(g, [cx - 0.85, 0.24, z], [cx + 0.85, 0.24, z], 0.025, steel);   // the hoops
  part(g, BOX(0.42, 0.05, 0.04), dark, cx, 0.16, -0.76);                      // the mirror arm
  part(g, BOX(0.2, 0.07, 0.02), smat(0x9aa4a6, 0.2), cx, 0.1, -0.74);         // the mirror
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.5), new THREE.MeshBasicMaterial({ color: 0xcfe0e8, transparent: true, opacity: 0.07, depthWrite: false }));
  glass.position.set(cx, -0.11, -0.85); g.add(glass);
  return g;
}
const COCKPITS = { uaz: () => buildUAZCabin() };
for (const t of ['su25', 'mig21', 'mig15', 'mig23', 'mig25', 'tu22']) COCKPITS[t] = () => buildJetCockpit(false);
for (const t of ['f4', 'f14', 'f86', 'b52']) COCKPITS[t] = () => buildJetCockpit(true);
COCKPITS.mi24 = () => buildGunshipCockpit(false);
COCKPITS.ah1 = () => buildGunshipCockpit(true);
COCKPITS.mi8 = () => buildCrewCockpit({ heli: true, w: 2.3, panes: 2, posts: [-0.2, 0.55], frame: 0x5f6a4e, wall: 0x7c8470, back: 1.1 });
COCKPITS.uh1 = () => buildCrewCockpit({ heli: true, west: true, w: 2.2, panes: 2, posts: [0.2], frame: 0x4f5a44, wall: 0x5f6650, back: 1.0 });
COCKPITS.an12 = () => buildCrewCockpit({ w: 2.4, panes: 3, posts: [-0.3, 0.4], frame: 0x8a908a, wall: 0x7e8c86, back: 1.4, engineer: true });
COCKPITS.il76 = () => buildCrewCockpit({ w: 2.6, panes: 3, posts: [-0.3, 0.4], frame: 0x8a908a, wall: 0x7e8c86, back: 1.5, engineer: true });
COCKPITS.c130 = () => buildCrewCockpit({ west: true, w: 2.6, panes: 4, posts: [-0.25, 0.4], frame: 0x55585a, wall: 0x6e7476, back: 1.5, engineer: true });
COCKPITS.c141 = () => buildCrewCockpit({ west: true, w: 2.7, panes: 3, posts: [-0.25, 0.4], frame: 0x55585a, wall: 0x6e7476, back: 1.5, engineer: true });

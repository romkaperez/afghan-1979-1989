'use strict';
// ======================= FINE DETAIL ON THE MODELS =======================
// Laid over the finished models of models.js and its neighbours, for every type at once:
//  - a shader on the skins: panel joints, rows of rivets, streaks of dirt, counted in metres on the model itself
//  - track links, tow hooks, handles, tools, periscopes, aerials on the ground vehicles
//  - canopy frames, pitot tubes, aerials, navigation lights on the aircraft
// The places are found with rays against the model, so a piece always sits on its surface. A type's pieces are worked
// out once and merged into the model's own meshes; every later machine of the type shares those geometries.
for (const [n, sx, sy, k] of [['green', 1.9, 1.15, 0.6], ['greenD', 0.9, 0.7, 0.5], ['camo', 1.25, 0.8, 1], ['silver', 1.1, 0.7, 1], ['grey', 1.9, 1.2, 1], ['wgrey', 1.2, 0.75, 1], ['wtan', 1.3, 0.8, 1], ['wolive', 1.7, 1.05, 0.7], ['pick', 9, 9, 0.7]]) {
  const m = M[n]; if (!m) continue; const U = { dkS: { value: new THREE.Vector2(sx, sy) }, dkK: { value: k }, dkC: { value: n === 'camo' ? 1 : 0 }, dkB: { value: new THREE.Vector4(...({ green: [0.118, 0.13, 0.05, 1], greenD: [0.085, 0.092, 0.036, 1] }[n] || [0, 0, 0, 0])) }, dkD: { value: { green: 1, greenD: 0.9, wtan: 0.8, wolive: 1, pick: 0.85 }[n] || 0.16 }, dkA: { value: ['camo', 'silver', 'grey', 'wgrey'].includes(n) ? 1 : 0 } };
  if (U.dkD.value > 0.5) { m.metalness = 0.06; m.roughness = 0.7; }   // paint, not metal: it takes its colour from the light
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vOP, vON; float dkHt = 0.0; uniform vec2 dkS; uniform vec4 dkB; uniform float dkK, dkC, dkD, dkA; float dkDu = 0.0;
        vec3 dkBump(vec3 n, float h) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, n), b = cross(n, sx); float d = dot(sx, a); vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(d) * n - g); }
        float dkH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float dkN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dkH(i), dkH(i + vec2(1, 0)), f.x), mix(dkH(i + vec2(0, 1)), dkH(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 an = abs(vON); vec2 q = an.y > max(an.x, an.z) ? vOP.zx : an.x > an.z ? vOP.zy : vOP.xy;
          float fw = max(length(fwidth(vOP)), 1e-4); vec2 c = q / dkS; c.x += dkH(vec2(floor(c.y), 3.0)); vec2 id = floor(c), d = (0.5 - abs(fract(c) - 0.5)) * dkS;
          float e = min(d.x, d.y), ln = (1.0 - smoothstep(0.004, 0.009 + fw, e)) * clamp(0.02 / fw, 0.0, 1.0);
          float al = d.x < d.y ? q.y : q.x; vec2 rv = vec2((fract(al / 0.085) - 0.5) * 0.085, e - 0.035);
          float rt = (1.0 - smoothstep(0.006, 0.009 + fw, length(rv))) * clamp(0.008 / fw - 0.3, 0.0, 1.0);
          if (dkC > 0.5) { float c1 = dkN(vOP.zy * vec2(0.55, 0.8) + vOP.x * 0.6 + 7.0), c2 = dkN(vOP.zx * vec2(0.6, 0.7) + vOP.y * 0.5 + 31.0); vec3 cs = vec3(0.45, 0.34, 0.165); cs = mix(cs, vec3(0.195, 0.095, 0.042), smoothstep(0.56, 0.59, c1)); cs = mix(cs, vec3(0.095, 0.135, 0.05), smoothstep(0.60, 0.63, c2)); diffuseColor.rgb = cs; }
          if (dkB.a > 0.5) diffuseColor.rgb = dkB.rgb * clamp(0.72 + 3.6 * dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), 0.72, 1.4) * (0.88 + 0.24 * dkN(q * 0.7 + 9.0));   // olive paint, faded in patches
          float cn = dkN(q * 34.0) * 0.55 + dkN(q * 11.0 + 5.0) * 0.45, ew = 1.0 - smoothstep(0.0, 0.055, e), ck = clamp(0.03 / fw, 0.0, 1.0);   // paint chipped along the joints: primer and rust, bare steel inside
          float chip = smoothstep(0.80 - 0.26 * ew, 0.83 - 0.26 * ew, cn + 0.1 * dkN(q * 95.0) - 0.05) * ck * dkK, core = smoothstep(0.86 - 0.26 * ew, 0.90 - 0.26 * ew, cn + 0.06 * dkN(q * 120.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.045, 0.02), chip * 0.8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.265, 0.25), chip * core * 0.7);
          if (an.y < 0.6) { float sx1 = an.x > an.z ? vOP.z : vOP.x, sr = dkN(vec2(sx1 * 21.0, vOP.y * 1.3)) * dkN(vec2(sx1 * 6.0 + 3.0, 1.0 + floor(c.y))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.055, 0.022), smoothstep(0.42, 0.75, sr) * 0.5 * dkK * dkD); }   // rust running down
          if (dkA > 0.5) { float g = an.y > an.x ? vOP.x : vOP.y, st = dkN(vec2(g * 7.0, vOP.z * 0.9 + 4.0)) * (0.5 + 0.5 * dkN(vec2(g * 41.0, vOP.z * 1.1))); diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(0.3, 0.8, st) - 0.3 * smoothstep(0.1, -0.85, vON.y) * (0.6 + 0.6 * dkN(q * 1.3)); diffuseColor.rgb *= 0.93 + 0.14 * dkN(q * 0.45 + 2.0); }   // oil and grime drawn back by the air, a dirty belly, paint faded in patches
          float dirt = dkN(q * vec2(5.0, 1.1)) * 0.6 + dkN(q * 0.9) * 0.4;
          diffuseColor.rgb *= 1.0 + dkK * (-0.5 * ln - 0.28 * rt + (dkH(id) - 0.5) * 0.12 - 0.22 * smoothstep(0.45, 0.85, dirt));
          { float dn = dkN(q * 1.7 + 3.0) * 0.5 + dkN(q * 7.0) * 0.3 + dkN(q * 31.0) * 0.2; dkDu = dkD * clamp(smoothstep(0.5, 0.95, vON.y) * smoothstep(0.25, 0.85, dn) * 0.5 + smoothstep(1.15, 0.2, vOP.y) * (0.08 + 0.6 * smoothstep(0.2, 0.8, dn)) + 0.18 * smoothstep(0.5, 0.8, dn) + 0.12 * ln, 0.0, 0.62); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.27, 0.165) * (0.8 + 0.4 * dn), dkDu); }   // dust on top, below and in the joints
          dkHt = -0.0035 * ln + 0.0022 * rt + dkN(q * 3.1) * 0.012 * dkK + (fw < 0.03 ? dkN(q * 75.0) * 0.0006 * clamp(0.01 / fw, 0.0, 1.0) : 0.0); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1.0, dkDu); float metalnessFactor0 = 1.0 - dkDu;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= metalnessFactor0;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = dkBump(normal, dkHt);');
  };
  m.needsUpdate = true;
}

const DET = { cache: {}, ray: new THREE.Raycaster(), dir: V3() };
// rays against the meshes of one group, in the group's own space
function detSurf(g) {
  const root = new THREE.Group(), ms = g.children.filter(o => o.isMesh && !(o.material.transparent && o.material !== M.glass)).map(o => { const c = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.src = o; root.add(c); return c; });
  root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root);
  const hit = (x, y, z, dx, dy, dz, only) => { DET.ray.set(V3(x, y, z), DET.dir.set(dx, dy, dz)); DET.ray.far = 200; const h = DET.ray.intersectObjects(only ? ms.filter(m => m.src.material === only) : ms.filter(m => m.src.material !== M.star && m.src.material !== M.mark))[0]; return h ? h.point : null; };
  return { bb, hit, top: (x, z) => { const h = hit(x, 60, z, 0, -1, 0); return h ? h.y : null; }, bot: (x, z) => { const h = hit(x, -60, z, 0, 1, 0); return h ? h.y : null; },
    side: (s, y, z) => { const h = hit(s * 60, y, z, -s, 0, 0); return h ? h.x : null; }, end: (s, x, y) => { const h = hit(x, y, s * 60, 0, 0, -s); return h ? h.z : null; } };
}
// new parts of a group join its meshes of the same material; groups inside it are left alone
function detMerge(g, add) {
  const by = new Map();
  for (const c of [...g.children, ...add.children]) if (c.isMesh && !c.userData.keep && !Array.isArray(c.material)) {
    c.updateMatrix(); const geo = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(geo);
  }
  return [...by].map(([mat, gs]) => [mat, THREE.BufferGeometryUtils.mergeBufferGeometries(gs)]);
}
function detPut(g, list, L) {   // the plain meshes stay for a distance
  for (const c of [...g.children]) if (c.isMesh && !c.userData.keep && !Array.isArray(c.material)) { c.visible = false; L.F.push(c); }
  for (const [mat, geo] of list) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); L.N.push(m); }
}

// ---- pieces ----
const dHandle = (a, x, y, z, len, ax = 'x', mat = M.steel) => { const X = ax === 'x', d = len / 2; part(a, X ? BOX(len, 0.018, 0.018) : BOX(0.018, 0.018, len), mat, x, y + 0.055, z); for (const s of [-1, 1]) part(a, BOX(0.018, 0.06, 0.018), mat, x + (X ? s * d : 0), y + 0.025, z + (X ? 0 : s * d)); };
const dRail = (a, S, s, y, z, len) => { const x0 = S.side(s, y, z - len / 2), x1 = S.side(s, y, z + len / 2); if (x0 === null || x1 === null || Math.abs(x0 - x1) > 0.4) return; const p = (x, zz) => [x + s * 0.06, y, zz]; barTo(a, p(x0, z - len / 2), p(x1, z + len / 2), 0.02, M.steel); barTo(a, [x0, y, z - len / 2], p(x0, z - len / 2), 0.02, M.steel); barTo(a, [x1, y, z + len / 2], p(x1, z + len / 2), 0.02, M.steel); };
const dScope = (a, S, x, z, w = 0.16) => { const y = S.top(x, z); if (y === null) return; part(a, BOX(w, 0.1, 0.1), M.greenD, x, y + 0.04, z); part(a, BOX(w * 0.8, 0.05, 0.012), M.glass, x, y + 0.055, z - 0.055); };
const dAerial = (a, S, x, z, h = 2.3) => { const y = S.top(x, z); if (y === null) return; part(a, CYL(0.045, 0.06, 0.14, 8), M.black, x, y + 0.06, z); part(a, CYL(0.006, 0.013, h, 5), M.black, x, y + 0.12 + h / 2, z); };
const dTools = (a, S, x, z) => {   // a shovel, a pick handle and a bar strapped along the fender
  const y = S.top(x, z); if (y === null) return;
  tubeZ(a, 0.016, 1.0, M.wood, x, y + 0.04, z, 6); part(a, BOX(0.17, 0.02, 0.26), M.steel, x, y + 0.04, z - 0.62); tubeZ(a, 0.02, 0.85, M.wood, x + 0.12, y + 0.04, z + 0.05, 6); tubeZ(a, 0.012, 1.15, M.steel, x - 0.12, y + 0.035, z, 6);
  for (const k of [-0.3, 0.3]) part(a, BOX(0.36, 0.05, 0.035), M.black, x, y + 0.035, z + k);
};
const dHook = (a, S, s, x, y) => { const z = S.end(s, x, y); if (z === null) return; part(a, BOX(0.12, 0.14, 0.1), M.steel, x, y, z + s * 0.03); const t = new THREE.TorusGeometry(0.075, 0.02, 5, 10); part(a, t, M.steel, x, y - 0.05, z + s * 0.12, 0, Math.PI / 2, 0); };
const dCable = (a, S, pts) => { let p = null; for (const [x, z] of pts) { const y = S.top(x, z); if (y === null) { p = null; continue; } const q = [x, y + 0.025, z]; if (p && Math.abs(p[1] - q[1]) < 0.25) barTo(a, p, q, 0.032, M.steel); p = q; } };
const dLouvre = (a, S, x, z, w, l, n) => { const y = S.top(x, z); if (y === null) return; part(a, BOX(w, 0.03, l), M.black, x, y + 0.01, z); for (let i = 0; i < n; i++) part(a, BOX(w * 0.96, 0.05, 0.025), M.steel, x, y + 0.035, z - l / 2 + (i + 0.5) * l / n, 0.5); for (const s of [-1, 1]) part(a, BOX(0.03, 0.06, l), M.steel, x + s * w / 2, y + 0.03, z); };
const dLamp = (a, S, x, y) => { const z = S.end(-1, x, y); if (z === null) return; for (const k of [-0.09, 0, 0.09]) part(a, BOX(0.014, 0.24, 0.014), M.steel, x + k, y, z - 0.09); for (const k of [-0.11, 0.11]) { part(a, BOX(0.21, 0.014, 0.014), M.steel, x, y + k, z - 0.09); for (const e of [-1, 1]) part(a, BOX(0.014, 0.014, 0.1), M.steel, x + e * 0.1, y + k, z - 0.045); } };
const dCan = (a, x, y, z, ry = 0) => { const g = grp(a, x, y, z); g.rotation.y = ry; g.updateMatrix(); for (const [w, h, d, m, px, py] of [[0.34, 0.44, 0.15, M.greenD, 0, 0.22], [0.2, 0.03, 0.03, M.black, 0, 0.49], [0.06, 0.05, 0.06, M.steel, 0.12, 0.46]]) { const o = part(a, BOX(w, h, d), m, 0, 0, 0); o.position.set(px, py, 0).applyMatrix4(g.matrix); o.rotation.y = ry; } a.remove(g); };
// real links laid round where the plain track runs
function dTracks(a, hull) {
  const tm = hull.children.find(o => o.isMesh && o.material === M.track); if (!tm) return;
  const P = tm.geometry.attributes.position; let xo = 0, xi = 9, y0 = 9, y1 = -9, z0 = 99, z1 = -99;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x > 0) { xo = Math.max(xo, x); xi = Math.min(xi, x); } y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const w = xo - xi, x = (xo + xi) / 2, r = (y1 - y0) / 2, yc = (y0 + y1) / 2, za = z0 + r, zb = z1 - r, run = zb - za, per = 2 * run + 2 * Math.PI * r, n = Math.round(per / 0.165);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    let d = i / n * per, y, z, an;
    if (d < run) { z = za + d; y = yc - r; an = 0; } else if ((d -= run) < Math.PI * r) { an = -d / r; z = zb + Math.sin(-an) * r; y = yc - Math.cos(an) * r; } else if ((d -= Math.PI * r) < run) { z = zb - d; y = yc + r; an = Math.PI; } else { d -= run; an = Math.PI - d / r; z = za - Math.sin(d / r) * r; y = yc + Math.cos(d / r) * r; }
    const ny = (y - yc) / r, nz = z > zb ? (z - zb) / r : z < za ? (z - za) / r : 0;
    part(a, BOX(w + 0.03, 0.04, 0.135), M.steel, s * x, y + ny * 0.012, z + nz * 0.012, an); part(a, BOX(w * 0.86, 0.03, 0.03), M.track, s * x, y + ny * 0.04, z + nz * 0.04, an);
  }
}

// ---- ground vehicles: what is common, then what is each one's own ----
function detGround(t, m, A) {
  const S0 = m.root.children[0], a = A.hull, S = A.S, h = m.half, trk = !!S0.children.find(o => o.material === M.track), sov = ['t62', 'bmp', 'btr', 'zil', 'zilf', 'zila', 'zilw', 'fuel', 'uaz', 'grad', 'konkurs', 'shilka', 'strela10'].includes(t);
  if (trk) dTracks(a, S0);
  const zF = S.bb.min.z, zB = S.bb.max.z, hy = trk ? 0.75 : 0.72, W = h.x;
  for (const s of [-1, 1]) for (const x of [-0.55, 0.55]) dHook(a, S, s, x * W / 1.5, hy);
  for (const s of [-1, 1]) { const z = S.end(1, s * W * 0.72, 1.05); if (z !== null) { part(a, BOX(0.16, 0.1, 0.05), M.black, s * W * 0.72, 1.05, z + 0.02); part(a, BOX(0.07, 0.07, 0.03), DET.red, s * W * 0.72 - 0.03, 1.05, z + 0.05); part(a, BOX(0.05, 0.07, 0.03), M.light, s * W * 0.72 + 0.045, 1.05, z + 0.05); } }   // tail lamps
  if (['zil', 'zilf', 'zila', 'zilw', 'fuel', 'grad'].includes(t)) {
    const z = S.end(-1, 0, 1.6), cz = t === 'grad' ? -1.65 : -1.35, wx = 1.2;
    for (let i = 0; i < 9; i++) part(a, BOX(0.05, 0.55, 0.05), M.steel, -0.44 + i * 0.11, 1.55, z - 0.02); part(a, BOX(1.1, 0.06, 0.07), M.greenD, 0, 1.85, z - 0.02); part(a, BOX(1.1, 0.06, 0.07), M.greenD, 0, 1.26, z - 0.02);
    for (const s of [-1, 1]) {
      const x = s * (wx + 0.01); part(a, BOX(0.03, 0.03, 0.16), M.steel, x + s * 0.03, 1.95, cz + 0.45);
      for (const [y, d, hh] of [[1.52, 1.1, 0.02], [2.62, 1.1, 0.02]]) part(a, BOX(0.02, hh, d), M.black, x, y, cz); for (const k of [-0.55, 0.55]) part(a, BOX(0.02, 1.1, 0.02), M.black, x, 2.07, cz + k);   // the doors
      part(a, BOX(0.3, 0.04, 0.5), M.steel, s * 1.12, 0.85, cz); part(a, BOX(0.3, 0.04, 0.4), M.steel, s * 1.12, 1.18, cz);   // steps
      barTo(a, [s * 1.2, 2.45, cz - 0.7], [s * 1.52, 2.5, cz - 0.85], 0.02, M.steel); part(a, BOX(0.19, 0.32, 0.04), M.black, s * 1.56, 2.4, cz - 0.86); part(a, BOX(0.16, 0.28, 0.01), M.silver, s * 1.56, 2.4, cz - 0.835);
      barTo(a, [s * 0.3, S.top(s * 0.3, cz - 0.6) - 0.62, cz - 0.86], [s * 0.6, 2.42, cz - 0.83], 0.014, M.black);   // wipers
      tubeZ(a, 0.27, 0.95, M.greenD, s * 0.98, 0.85, -0.05, 14); for (const k of [-0.3, 0.3]) tubeZ(a, 0.28, 0.04, M.steel, s * 0.98, 0.85, -0.05 + k, 14);   // fuel tanks
      for (const zz of [1.0, 2.45]) { part(a, BOX(0.5, 0.03, 1.25), M.black, s * 0.98, 1.17, zz); part(a, BOX(0.42, 0.45, 0.02), M.rubber, s * 0.98, 0.95, zz + 0.66); }
      dHandle(a, s * 0.45, S.top(s * 0.45, cz + 0.2) || 2.7, cz + 0.2, 0.3);
    }
    for (const zz of [-2.5, 1.0, 2.45]) { tubeX(a, 0.07, 1.9, M.black, 0, 0.56, zz, 8); part(a, new THREE.SphereGeometry(0.19, 10, 8), M.black, 0, 0.56, zz); }
    tubeZ(a, 0.05, 1.7, M.black, 0, 0.66, -0.9, 8); for (const x of [-0.35, 0, 0.35]) { const y = S.top(x, cz - 0.55); if (y) part(a, BOX(0.12, 0.06, 0.06), DET.amber, x, y + 0.02, cz - 0.6); }
    if (t === 'zil') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { part(a, BOX(0.05, 0.62, 0.07), M.greenD, s * 1.25, 1.4, -0.35 + i * 0.78); part(a, BOX(0.02, 0.02, 0.7), M.black, s * 1.22, 1.78, -0.05 + i * 0.72); }
    if (t === 'zil') for (let i = 0; i < 5; i++) { const g = new THREE.TorusGeometry(1.21, 0.025, 5, 14, Math.PI); g.scale(1, 0.31, 1); part(a, g, M.tarp, 0, 2.9, -0.3 + i * 0.95); }
    if (t === 'fuel') { for (const zz of [0, 1.6, 3.2]) tubeZ(a, 0.97, 0.05, M.greenD, 0, 2.05, zz, 20); part(a, BOX(0.7, 0.03, 3.4), M.steel, 0, 3.02, 1.7); for (const s of [-1, 1]) { dHandle(a, s * 0.35, 3.02, 2.4, 0.9, 'z'); barTo(a, [s * 0.2, 0.9, 3.72], [s * 0.2, 3.0, 3.5], 0.025, M.steel); } for (let i = 0; i < 6; i++) part(a, BOX(0.4, 0.025, 0.025), M.steel, 0, 1.1 + i * 0.32, 3.7 - i * 0.03); }
    if (t === 'grad') { for (const s of [-1, 1]) { part(a, BOX(0.5, 0.45, 0.9), M.green, s * 0.95, 1.7, 0.1); dHandle(a, s * 0.95, 1.92, 0.1, 0.4, 'z'); } }
  } else if (['uaz', 'jeep', 'tech'].includes(t)) {
    const z = S.end(-1, 0, 0.95), w = W - 0.05, n = t === 'uaz' ? 7 : 9; for (let i = 0; i < n; i++) part(a, BOX(0.035, 0.28, 0.03), M.black, (i - (n - 1) / 2) * 0.085, 0.95, z - 0.01);
    const cz = t === 'tech' ? -0.25 : t === 'uaz' ? 0.1 : 0.1;
    for (const s of [-1, 1]) {
      const x = S.side(s, 0.98, cz); if (x !== null) { for (const k of [-0.48, 0.48]) part(a, BOX(0.015, 0.62, 0.015), M.black, x, 0.95, cz + k); part(a, BOX(0.015, 0.015, 0.96), M.black, x, 0.64, cz); part(a, BOX(0.03, 0.025, 0.12), M.steel, x + s * 0.02, 1.12, cz + 0.36); }
      const my = t === 'jeep' ? 1.2 : 1.35; barTo(a, [s * w * 0.95, my, cz - 0.62], [s * (w + 0.18), my + 0.12, cz - 0.66], 0.016, M.steel); part(a, BOX(0.14, 0.12, 0.03), M.black, s * (w + 0.2), my + 0.17, cz - 0.66);
      if (t !== 'tech') { tubeZ(a, 0.1, 0.05, M.light, s * 0.56, 0.98, z - 0.02, 12); const r = new THREE.TorusGeometry(0.105, 0.015, 5, 14); part(a, r, M.steel, s * 0.56, 0.98, z - 0.045); }
      for (const zz of t === 'uaz' ? [-1.25, 1.25] : t === 'jeep' ? [-1.05, 1.05] : [-1.55, 1.4]) { const g = new THREE.TorusGeometry(0.47, 0.035, 5, 12, Math.PI); part(a, g, t === 'jeep' ? M.wolive : t === 'uaz' ? M.green : M.black, s * (w - 0.04), 0.4, zz, 0, Math.PI / 2, 0); }
      const ty = S.top(s * 0.4, z + 0.5); if (ty) part(a, BOX(0.02, 0.015, 0.8), M.black, s * 0.62, ty + 0.005, z + 0.55);
    }
    for (const zz of t === 'uaz' ? [-1.25, 1.25] : t === 'jeep' ? [-1.05, 1.05] : [-1.55, 1.4]) { tubeX(a, 0.045, W * 1.5, M.black, 0, 0.4, zz, 8); part(a, new THREE.SphereGeometry(0.12, 8, 6), M.black, 0.1, 0.4, zz); }
    if (t === 'uaz') { for (let i = 0; i < 4; i++) part(a, BOX(1.74, 0.03, 0.05), M.greenD, 0, 2.03, -0.45 + i * 0.68); for (const s of [-1, 1]) part(a, BOX(0.02, 0.32, 0.5), M.glass, s * 0.86, 1.72, 0.1); dCan(a, 0.55, 0.75, 2.05); }
    if (t === 'jeep') { const g = new THREE.TorusGeometry(0.19, 0.015, 6, 16); part(a, g, M.black, -0.4, 1.32, -0.12, -0.5); barTo(a, [-0.4, 1.3, -0.14], [-0.4, 1.1, -0.5], 0.025, M.black); dCan(a, -0.58, 0.72, 1.76); dTools(a, S, 0.6, -1.1); }
    if (t === 'tech') { for (const s of [-1, 1]) { barTo(a, [s * 0.82, 1.2, 0.5], [s * 0.82, 1.95, 0.5], 0.05, M.steel); part(a, BOX(0.05, 0.05, 1.95), M.steel, s * 0.88, 1.3, 1.45); } part(a, BOX(1.7, 0.05, 0.05), M.steel, 0, 1.95, 0.5); dCan(a, -0.6, 0.86, 0.75); dCan(a, 0.6, 0.86, 0.75); for (let i = 0; i < 3; i++) part(a, BOX(0.42, 0.2, 0.26), M.wtan, 0.58, 0.96, 1.4 + i * 0.3); tubeX(a, 0.24, 1.0, M.tarp, 0, 2.02, -0.2, 10); }
  } else {   // armour
    const yT = S.top(0.25 * W, zF * 0.25) || h.y * 2;
    for (const x of [-0.75, 0.75]) for (const y of [1.2, 1.25]) { if (y === 1.2 && t !== 'm60') dLamp(a, S, x * W * 0.9, y); }
    if (!VSPEC[t].spg && t !== 'm1') dTools(a, S, W * 0.88 * (t === 'm60' ? -1 : 1) * (t === 't62' ? -1 : 1), t === 't62' ? -1.5 : -0.9);
    const cx = W * 0.8; dCable(a, S, Array.from({ length: 9 }, (_, i) => [t === 't62' ? cx : -cx, zF * 0.55 + i * (zB - zF) * 0.08]));
    for (const s of [-1, 1]) for (const z of [0.12, 0.45, 0.78]) { const y = Math.min(1.55, yT - 0.18), zz = lerp(zF, zB, 0.12 + z * 0.8); dRail(a, S, s, y, zz, 0.42); }
    for (let i = -1; i < 2; i++) dScope(a, S, (t === 't62' || t === 'm60' ? 0 : -W * 0.38) + i * 0.24, zF * (t === 'btr' || t === 'konkurs' ? 0.42 : 0.5), 0.17);
    if (['bmp', 'm113', 'm901', 'm163', 'chap', 'strela10', 'shilka'].includes(t)) { dLouvre(a, S, W * 0.42, zF * 0.42, 0.8, 0.75, 7); dAerial(a, S, -W * 0.8, zB * 0.7); }
    if (t === 't62' || t === 'm60') { dLouvre(a, S, -0.55, zB * 0.68, 0.85, 0.7, 7); dLouvre(a, S, 0.55, zB * 0.68, 0.85, 0.7, 7); }
    if (t === 't62') for (const s of [-1, 1]) { const y = S.top(s * 0.5, -2.35); if (y) part(a, BOX(1.15, 0.13, 0.03), M.green, s * 0.5, y + 0.06, -2.35, 0, s * 0.35, 0); for (let i = 0; i < 3; i++) for (const k of [-0.35, 0.35]) if (s > 0) part(a, BOX(0.53, 0.45, 0.04), M.steel, 1.42, 1.56, -0.6 + i * 1.25 + k); for (let i = 0; i < 2; i++) if (s < 0) { part(a, BOX(0.47, 0.02, 0.92), M.green, -1.42, 1.7, 0.4 + i * 1.1); part(a, BOX(0.02, 0.1, 0.08), M.steel, -1.66, 1.6, 0.4 + i * 1.1); } }
    if (t === 'bmp') { part(a, BOX(2.3, 0.05, 0.6), M.greenD, 0, S.top(0, -2.75) + 0.05, -2.75, 0.5); for (let i = 0; i < 4; i++) dHandle(a, i % 2 ? 0.55 : -0.55, 1.91, 0.6 + Math.floor(i / 2), 0.25); for (const s of [-1, 1]) { part(a, BOX(0.06, 0.3, 0.05), M.steel, s * 0.14, 1.2, 3.43); part(a, BOX(0.35, 0.2, 0.02), M.glass, s * 0.62, 1.52, 3.41); part(a, BOX(0.03, 0.4, 5.2), M.greenD, s * 1.53, 0.98, 0.05); } }
    if (t === 'btr' || t === 'konkurs') {
      for (const s of [-1, 1]) { for (const z of t === 'btr' ? [-2.55, -1.2, 0.95, 2.35] : [-1.65, 1.5]) { const g = new THREE.TorusGeometry(0.63, 0.035, 5, 12, Math.PI); part(a, g, M.green, s * (W - 0.12), 0.58, z, 0, Math.PI / 2, 0); } const x = S.side(s, 1.35, zB * 0.75); if (x !== null) { tubeZ(a, 0.1, 0.9, M.steel, x + s * 0.02, 1.4, zB * 0.7, 10); tubeZ(a, 0.07, 0.06, M.black, x + s * 0.02, 1.4, zB * 0.7 + 0.48, 10); } }
      dAerial(a, S, -W * 0.55, zB * 0.35, 2.6); dLouvre(a, S, 0, zB * 0.6, 1.2, 0.7, 7); for (const s of [-1, 1]) dHandle(a, s * W * 0.4, S.top(s * W * 0.4, 0.4) || 1.98, 0.4, 0.28);
      const y = S.top(0, zF * 0.78); if (y) part(a, BOX(W * 1.35, 0.05, 0.5), M.greenD, 0, y + 0.04, zF * 0.78, 0.35);
    }
    if (t === 'mlrs') { for (const s of [-1, 1]) { for (const k of [-0.5, 0.5]) part(a, BOX(0.02, 1.0, 0.02), M.black, s * 1.41, 2.0, -2.4 + k); part(a, BOX(0.02, 0.35, 0.6), M.glass, s * 1.41, 2.25, -2.4); part(a, BOX(0.05, 0.03, 0.15), M.steel, s * 1.43, 1.85, -2.05); } for (let i = 0; i < 4; i++) part(a, BOX(0.04, 0.56, 0.06), M.wolive, -1.2 + i * 0.8, 2.2, -3.34); dAerial(a, S, 1.1, -1.7); }
    if (t === 'm60') for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) part(a, BOX(0.03, 0.42, 0.03), M.steel, s * 1.71, 1.6, 0.55 + i * 0.55); part(a, BOX(0.55, 0.1, 0.12), M.steel, s * 0.6, 1.1, zB + 0.02); }
  }
}
function detTurret(t, m, A) {
  if (!m.turret) return; const a = A.turret, S = A.ST, b = S.bb, w = b.max.x - b.min.x, big = w > 1.4;
  if (t === 't62' || t === 'm60') {
    for (const s of [-1, 1]) for (const z of [-0.35, 0.35, 0.95]) dRail(a, S, s, 0.35, z, 0.5);
    dAerial(a, S, -0.75, 0.75, 2.8); dAerial(a, S, 0.8, 1.0, 2.4); for (const x of [-0.7, -0.5, 0.25, 0.65]) dScope(a, S, x, x < 0 ? -0.12 : -0.05, 0.14);
    if (t === 't62') { const g = new THREE.TorusGeometry(0.36, 0.025, 5, 18); part(a, g, M.greenD, 0.45, 0.9, 0.35, Math.PI / 2); part(a, BOX(0.2, 0.16, 0.24), M.greenD, -0.62, 1.02, 0.1); for (let i = 0; i < 3; i++) part(a, BOX(0.16, 0.07, 0.3), M.steel, -1.08, 0.4 + 0.02 * i, 0.35 + i * 0.32, 0, 0, 1.2); tubeX(a, 0.13, 1.5, M.tarp, 0, 0.55, 1.45, 10); for (const x of [-0.45, 0.45]) tubeX(a, 0.135, 0.04, M.black, x, 0.55, 1.45, 10); }
    else { for (let i = 0; i < 9; i++) part(a, BOX(0.02, 0.5, 0.02), M.steel, -1.2 + i * 0.3, 0.5, 2.62); for (const y of [0.25, 0.5, 0.75]) part(a, BOX(2.45, 0.02, 0.02), M.steel, 0, y, 2.62); tubeX(a, 0.16, 1.7, M.tarp, 0, 0.78, 2.4, 10); part(a, BOX(0.25, 0.2, 0.3), M.wolive, 0.9, 1.3, 0.45); for (const s of [-1, 1]) dCan(a, s * 1.38, 0.15, 1.5, Math.PI / 2); }
  } else if (['bmp', 'btr'].includes(t)) {
    dScope(a, S, -0.22, -0.12, 0.16); dScope(a, S, 0.05, -0.2, 0.12); for (const s of [-1, 1]) dRail(a, S, s, 0.2, 0.05, 0.3); part(a, new THREE.SphereGeometry(0.1, 10, 8), M.black, -0.3, S.top(-0.3, -0.25) + 0.08, -0.25);
  } else if (['shilka', 'm163', 'strela10', 'chap', 'zu23', 'vulcan', 'm901', 'konkurs', 'mlrs'].includes(t)) {
    for (const s of [-1, 1]) { dRail(a, S, s, (b.min.y + b.max.y) * 0.4, (b.min.z + b.max.z) / 2, Math.min(0.5, (b.max.z - b.min.z) * 0.4)); } if (big) dHandle(a, w * 0.25, S.top(w * 0.25, (b.min.z + b.max.z) / 2) || b.max.y, (b.min.z + b.max.z) / 2, 0.3);
  }
}
function detGun(t, m, A) {
  if (!m.gun) return; const a = A.gun;
  if (t === 't62' || t === 'm60') { const O = t === 't62' ? M.green : M.wolive; tubeZ(a, 0.02, 0.35, M.steel, 0.24, 0.05, -0.28, 6); for (const z of [-1.1, -3.05, -3.95]) tubeZ(a, 0.118, 0.05, M.steel, 0, 0, t === 't62' ? z : z + 1, 14); tubeZ(a, 0.112, 0.12, M.greenD, 0, 0, -5.28, 14); for (let i = 0; i < 4; i++) part(a, BOX(0.66 - i * 0.05, 0.46 - i * 0.05, 0.03), O, 0, 0, -0.2 - i * 0.06); }
  else if (t === 'bmp') { tubeZ(a, 0.02, 0.3, M.steel, 0.17, 0, -0.2, 6); for (let i = 0; i < 4; i++) part(a, BOX(0.24, 0.012, 0.16), M.greenD, 0, 0.26, -0.15, 0, 0, i * Math.PI / 4); tubeZ(a, 0.075, 0.05, M.steel, 0, 0, -2.02, 12); }
  else if (t === 'btr') { for (let i = 0; i < 6; i++) tubeZ(a, 0.062, 0.03, M.steel, 0, 0, -0.5 - i * 0.14, 10); tubeZ(a, 0.055, 0.14, M.steel, 0, 0, -2.32, 10, 0.075); }
  else if (['dshk', 'm2', 'tech', 'm113'].includes(t)) {
    if (t === 'dshk') for (let i = 0; i < 14; i++) tubeZ(a, 0.042, 0.018, M.steel, 0, 0.02, -0.38 - i * 0.045, 10); else for (let i = 0; i < 8; i++) for (const s of [-1, 1]) part(a, BOX(0.012, 0.03, 0.035), M.steel, s * 0.052, 0.02, -0.22 - i * 0.06);
    part(a, BOX(0.012, 0.09, 0.012), M.steel, 0, 0.1, -1.05); part(a, BOX(0.06, 0.05, 0.03), M.steel, 0, 0.13, 0.3);
    part(a, BOX(0.2, 0.2, 0.3), M.greenD, -0.22, -0.06, 0.05); for (let i = 0; i < 6; i++) tubeZ(a, 0.012, 0.13, M.brass, -0.12 + i * 0.012, 0.06 - Math.abs(i - 3) * 0.008, -0.02 + i * 0.026, 5); for (const s of [-1, 1]) part(a, CYL(0.016, 0.016, 0.13, 6), M.wood, s * 0.09, -0.02, 0.66); part(a, BOX(0.06, 0.02, 0.05), M.steel, 0.1, 0.02, 0.2);
  } else if (t === 'grad') for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const x = -0.9 + c * 0.2, y = r * 0.17; tubeZ(a, 0.056, 0.02, M.black, x, y, -2.505, 8); tubeZ(a, 0.079, 0.04, M.greenD, x, y, -2.46, 8); tubeZ(a, 0.056, 0.02, M.black, x, y, 0.505, 8); }
  else if (t === 'mlrs') { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) part(a, BOX(0.04, 0.98, 0.07), M.wolive, s * 1.27, 0.45, -3.2 + i * 0.95); part(a, BOX(0.05, 1.0, 4.42), M.black, 0, 0.45, -1.3); for (let i = 0; i < 5; i++) part(a, BOX(2.5, 0.04, 0.07), M.wolive, 0, 0.97, -3.2 + i * 0.95); }
  else if (t === 'zu23') for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) tubeZ(a, 0.045, 0.03, M.steel, s * 0.22, 0.02, -0.5 - i * 0.1, 8); part(a, BOX(0.04, 0.05, 0.3), M.steel, s * 0.22, 0.14, 0.2); }
  else if (t === 'podnos' || t === 'm29') { for (const z of [-0.3, -0.62]) tubeZ(a, 0.058, 0.05, M.steel, 0, 0, z, 10); part(a, BOX(0.05, 0.09, 0.06), M.black, -0.09, 0.05, -0.55); }
}

// ---- aircraft: the canopy's frame, probes, aerials, lights ----
function detAir(t, m, A) {
  const a = A.hull, S = A.S, b = S.bb, h = m.half, e = m.eye, heli = !!m.rotor, L = b.max.z - b.min.z, big = L > 25, f = A.frame, skin = m.root.children[0].children.filter(o => o.isMesh).sort((p, q) => q.geometry.attributes.position.count - p.geometry.attributes.position.count).find(o => o.material !== M.glass && o.material !== M.star).material, T = big ? 0.05 : 0.035;
  // hoops over the glass where it lies, and a spine along the top
  const g0 = m.root.children[0].children.find(o => o.isMesh && o.material === M.glass);
  if (g0 && e) {
    const cz = [], over = (x, z) => { const p = S.hit(x, 60, z, 0, -1, 0, M.glass), q = S.top(x, z); return p && q !== null && p.y > q - 0.02 ? p : null; };
    for (let z = e.z - (big ? 4 : 2.8); z <= e.z + (big ? 4 : 2.8); z += 0.1) if (over(0, z)) cz.push(z);
    if (cz.length > 4) {
      const z0 = cz[0], z1 = cz[cz.length - 1], n = Math.max(3, Math.round((z1 - z0) / (big ? 0.8 : 0.75)));
      for (let i = 0; i <= n; i++) { const z = lerp(z0 + 0.06, z1 - 0.06, i / n); let p = null; for (let x = -2.6; x <= 2.6; x += 0.1) { const q = over(x, z); if (q && p && Math.abs(q.y - p[1]) < 0.35) barTo(f, p, [q.x, q.y + 0.005, q.z], T, skin); p = q ? [q.x, q.y + 0.005, q.z] : null; } }
      let p = null; for (const z of cz) { const q = over(0, z); if (q && p && Math.abs(q.y - p[1]) < 0.3) barTo(f, p, [0, q.y + 0.005, z], T * 0.8, skin); p = q ? [0, q.y + 0.005, z] : null; }
    }
  }
  const blade = (x, z, up, k) => { const y = up ? S.top(x, z) : S.bot(x, z); if (y === null || up && y > e.y + 1.5) return; const s = up ? 1 : -1; part(a, BOX(0.03 * k, 0.32 * k, 0.24 * k), up ? skin : M.black, x, y + s * 0.14 * k, z, s * -0.3); };
  const k = big ? 1.9 : 1; blade(0, e.z + L * 0.12, true, k); blade(0, e.z + L * 0.2, false, k); blade(0, e.z + L * 0.36, false, k); if (big) blade(0, e.z + L * 0.25, true, k);
  for (const z of [e.z + L * 0.28, e.z + L * 0.05]) { const y = S.bot(0, z); if (y !== null) part(a, new THREE.SphereGeometry(0.06 * k, 8, 6), z > e.z + L * 0.1 ? DET.red : M.light, 0, y - 0.02, z); }
  if (!heli) {
    const nz = b.min.z, ny = S.hit(0, 60, nz + 0.4, 0, -1, 0), by = S.bot(0, nz + 0.4); if (ny && by !== null && t !== 'a10') tubeZ(a, 0.022 * k, 1.3 * k, M.steel, 0, (ny.y + by) / 2, nz - 0.45 * k, 6);
    if (!m.wings) for (const s of [-1, 1]) for (let x = h.x * 1.02; x > h.x * 0.7; x -= 0.15) { let hz = null; for (let z = b.min.z; z < b.max.z; z += 0.25) if (S.top(s * x, z) !== null) { hz = z; break; } if (hz === null) continue; const y = S.top(s * x, hz); part(a, new THREE.SphereGeometry(0.07 * k, 8, 6), s < 0 ? DET.red : DET.grn, s * x, y - 0.03, hz + 0.1); let te = hz; for (let z = hz; z < hz + 9; z += 0.2) { const q = S.top(s * x, z); if (q === null) break; te = z; } for (let i = 0; i < 3; i++) { const xx = s * (x - 0.1 - i * 0.45); tubeZ(a, 0.008 * k, 0.35 * k, M.black, xx, S.top(xx, te - 0.05) ?? y, te + 0.15 * k, 4); } break; }
    if (m.nozzles) for (const [x, y, z] of m.nozzles) for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2, r = 0.6; part(a, BOX(0.2, 0.03, 0.55), M.steel, x + Math.cos(q) * r, y + Math.sin(q) * r, z - 0.35, 0, 0, q + Math.PI / 2); }
  } else {
    for (const s of [-1, 1]) for (const z of [e.z + 1.9, e.z + 3.6]) { const y = m.cy, x = S.side(s, y, z), x2 = S.side(s, y + 0.45, z); if (x === null || x2 === null || Math.abs(x) > 1.7) continue; for (const d of [-0.45, 0.45]) part(a, BOX(0.03, 0.9, 0.025), M.black, x, y, z + d); part(a, BOX(0.03, 0.025, 0.9), M.black, x, y + 0.45, z); part(a, BOX(0.03, 0.025, 0.9), M.black, x, y - 0.45, z); part(a, BOX(0.05, 0.03, 0.14), M.steel, x + s * 0.02, y, z + 0.3); }   // doors
    for (const s of [-1, 1]) { const x = S.side(s, m.cy, e.z + 0.6); if (x !== null && !VSPEC[t].hold) { tubeZ(a, 0.018, 0.55, M.steel, x * 0.75, m.cy - 0.45, b.min.z + 0.15, 6); } }
    const y = S.top(0, L * 0.3 + e.z); if (y !== null) { barTo(a, [0, y + 0.25, e.z + L * 0.3], [0, (S.top(0, e.z + L * 0.62) ?? y) + 0.25, e.z + L * 0.62], 0.012, M.black); for (const z of [0.3, 0.62]) { const yy = S.top(0, e.z + L * z); if (yy !== null) part(a, BOX(0.02, 0.28, 0.02), M.black, 0, yy + 0.12, e.z + L * z); } }
  }
}
DET.red = new THREE.MeshStandardMaterial({ color: 0xa01810, emissive: 0x400805, roughness: 0.3 }); DET.grn = new THREE.MeshStandardMaterial({ color: 0x128a3a, emissive: 0x04300f, roughness: 0.3 }); DET.amber = new THREE.MeshStandardMaterial({ color: 0xc87a18, emissive: 0x3a1c02, roughness: 0.3 });
M.brass = new THREE.MeshStandardMaterial({ color: 0xb08a3c, roughness: 0.35, metalness: 0.8 });
for (const m of [DET.red, DET.grn, DET.amber, M.brass]) linMat(m);

function detApply(t, m) {
  const hull = m.root.children[0]; if (!hull || !hull.isGroup || hull === m.turret) return m;
  let C = DET.cache[t];
  if (!C) {
    const air = /plane|heli/.test(VSPEC[t].cls), A = { hull: new THREE.Group(), turret: new THREE.Group(), gun: new THREE.Group(), frame: new THREE.Group() };
    A.S = detSurf(hull); if (m.turret) A.ST = detSurf(m.turret);
    if (air) detAir(t, m, A); else if (VSPEC[t].cls === 'static') { if (t === 'zu23' || t === 'vulcan') detTurret(t, m, A); detGun(t, m, A); } else { detGround(t, m, A); detTurret(t, m, A); detGun(t, m, A); }
    for (const g of [A.hull, A.turret, A.gun, A.frame]) for (const o of [...g.children]) if (!o.isMesh || !isFinite(o.position.x + o.position.y + o.position.z)) g.remove(o);
    C = DET.cache[t] = {}; for (const [k, g] of [['hull', hull], ['turret', m.turret], ['gun', m.gun]]) if (g && A[k].children.length) C[k] = detMerge(g, A[k]);
    if (A.frame.children.length) C.frame = detMerge(new THREE.Group(), A.frame);
  }
  const L = { root: hull, N: [], F: [], d2: (/plane|heli/.test(VSPEC[t].cls) ? 110 : 60) ** 2, far: false, miss: 0 };
  if (C.hull) detPut(hull, C.hull, L); if (C.turret) detPut(m.turret, C.turret, L); if (C.gun) detPut(m.gun, C.gun, L);
  if (C.frame) { const g = m.canFrame = grp(hull); detPut(g, C.frame, L); }
  LODS.push(L);
  return m;
}
for (const t of Object.keys(VSPEC)) { const b = VSPEC[t].build; VSPEC[t].build = (...x) => { const m = b(...x); try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } }; }
// from the pilot's seat the cockpit has a frame of its own
const _detHull = ckHull; ckHull = function (u, on) { _detHull(u, on); if (u.m.canFrame) u.m.canFrame.visible = !on; };

const _lodFrame = renderFrame; renderFrame = function (dt) { lodStep(); _lodFrame(dt); };

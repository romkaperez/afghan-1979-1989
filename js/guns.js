'use strict';
// ======================= SURFACES AND WEAPONS =======================
// A shader that gives plain colours a surface - brushed and worn steel, wood grain, folds and weave of cloth, skin - as real
// relief under the light, counted in metres on the model. Then the weapons in the player's hands, cut from their side
// silhouettes with chamfered edges, held by hands with fingers. Soldiers near the camera carry the same weapons.
const SF_GLSL = `
  varying vec3 vSP, vSN; varying float vSK; varying vec2 vSM; float sfH = 0.0; vec3 sfG = vec3(0.0); uniform sampler2D sfT; uniform mat3 normalMatrix;
  float sfR(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float sfN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(sfR(i), sfR(i + vec3(1, 0, 0)), f.x), mix(sfR(i + vec3(0, 1, 0)), sfR(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(sfR(i + vec3(0, 0, 1)), sfR(i + vec3(1, 0, 1)), f.x), mix(sfR(i + vec3(0, 1, 1)), sfR(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  vec3 sfBump(vec3 n, float h) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, n), b = cross(n, sx); float d = dot(sx, a); vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(d) * n - g); }
`;
const SF_KIND = {
  metal: `float a = sfN(p * vec3(210.0, 210.0, 22.0)), b = sfN(p * 420.0), c = sfN(p * 22.0); diffuseColor.rgb *= 0.8 + 0.22 * a + 0.2 * c; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.205), smoothstep(0.62, 0.8, a * 0.6 + b * 0.4) * smoothstep(0.45, 0.8, c) * 0.35); sfH = b * 0.00016 * k;`,
  paint: `float a = sfN(p * 28.0), b = sfN(p * 130.0); diffuseColor.rgb *= 0.84 + 0.3 * a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.13, 0.125), smoothstep(0.7, 0.76, a * 0.6 + b * 0.4) * 0.7); sfH = b * 0.0002 * k;`,
  wood: `float w = sfN(p * vec3(26.0, 26.0, 5.0)), g = sfN(vec3(p.xy * 210.0, p.z * 11.0)), r = 0.5 + 0.5 * sin((p.y * 1.0 + p.x * 0.6) * 520.0 + w * 14.0); diffuseColor.rgb *= 0.62 + 0.3 * g + 0.26 * r * w + 0.18 * w; sfH = -g * 0.00022 * k;`,
  skin: `float a = sfN(p * 90.0), b = sfN(p * 420.0); diffuseColor.rgb *= vec3(0.93, 0.9, 0.88) + vec3(0.1, 0.13, 0.15) * a; sfH = b * 0.00012 * k;`,
  cloth: `vec3 an = pow(abs(vSN), vec3(3.0)); an /= an.x + an.y + an.z + 1e-4; vec3 q = p; q.y += vSM.x * 0.05; q.xz += vSM.y; vec3 tx = texture2D(sfT, q.zy * 2.9).xyz, ty = texture2D(sfT, q.xz * 2.9).xyz, tz = texture2D(sfT, q.xy * 2.9 + 0.37).xyz;
    float f = tx.z * an.x + ty.z * an.y + tz.z * an.z; tx = tx * 2.0 - 1.0; ty = ty * 2.0 - 1.0; tz = tz * 2.0 - 1.0; sfG = (vec3(0.0, tx.y, tx.x) * an.x + vec3(ty.x, 0.0, ty.y) * an.y + vec3(tz.x, tz.y, 0.0) * an.z) * min(k, 1.2) * vSK * (1.15 + 0.7 * abs(vSM.x));
    float wv = clamp(0.0011 / fw - 0.35, 0.0, 1.0), t = (sin((p.x + p.z) * 3600.0) * sin(p.y * 3600.0)) * wv; diffuseColor.rgb *= mix(1.0, 0.72 + 0.44 * f + 0.07 * t, vSK);`,
};
// creases of cloth: a tiling map, its slope in x and y and its height
const SF_FOLD = { value: (() => {
  const N = 256, h = new Float32Array(N * N), G = []; let s = 90125; for (let i = 0; i < 4096; i++) G.push((s = (s * 16807) % 2147483647) / 2147483647);
  const vn = (x, y, P, o) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => G[(((a % P + P) % P) * 37 + ((b % P + P) % P) * 101 + o * 577) & 4095]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, a = vn(u * 4, v * 4, 4, 1), b = vn(u * 4, v * 4, 4, 2);
    const w = (P, o, k) => { const t = 1 - Math.abs(2 * vn(u * P + (a - 0.5) * k, v * P + (b - 0.5) * k, P, o) - 1); return t * t * (3 - 2 * t); }; h[y * N + x] = 0.62 * w(4, 3, 1.8) + 0.28 * w(8, 4, 2.2) + 0.1 * w(17, 5, 2.0); }
  const d = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, q = t => clamp(Math.round(127.5 + t * 127.5), 0, 255); d[i] = q((at(x + 1, y) - at(x - 1, y)) * 9); d[i + 1] = q((at(x, y + 1) - at(x, y - 1)) * 9); d[i + 2] = Math.round(clamp(at(x, y), 0, 1) * 255); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})() };
// Cloth worn by a man moves: as a limb swings the folds gather, slide along it and smooth out again, the slack hangs down on the
// lower side, and a ripple runs over the jacket and the skirts as he goes. All of it from the lean and the place of the joint.
const SF_MOVE = `
  vec3 sfD = vec3(0.0);
  void sfMove(inout vec3 n) {
    float sc = length(modelMatrix[2].xyz), lean = modelMatrix[2].y / sc; vec3 dn = -vec3(modelMatrix[0].y, modelMatrix[1].y, modelMatrix[2].y) / sc; float go = (modelMatrix[3].x + modelMatrix[3].z) * 4.2;
    vec2 r = position.xz / max(length(position.xz), 0.02); float a = atan(position.x, -position.z), y = position.y, m = abs(lean);
    float p1 = y * 66.0 + lean * 7.0 + 1.9 * sin(a + 0.6), p2 = y * 38.0 + 2.0 * sin(a * 2.0) + go, A1 = 0.0062 * min(1.0, m * 1.6), A2 = 0.0026 + 0.003 * smoothstep(0.02, -0.25, y);
    float d = A1 * sin(p1) + A2 * sin(p2), hang = 0.02 * max(0.0, dot(r, dn.xz));
    sfD = vec3(r.x, 0.0, r.y) * (d + hang * length(dn.xz)); n = normalize(n - vec3(0.0, A1 * 66.0 * cos(p1) + A2 * 38.0 * cos(p2), 0.0) * 0.8 * (1.0 - abs(n.y))); vSM = vec2(lean, 0.012 * sin(go * 0.5));
  }
`;
function surf(m, kind, amp = 1, at = false, size = 1) {   // size: how many times larger the pattern is than on a man
  if (!m || m.userData.sf) return m; m.userData.sf = kind; const old = m.onBeforeCompile, mv = kind === 'cloth' && m.vertexColors && !m.userData.still;
  m.onBeforeCompile = (sh, r) => {
    if (old) old.call(m, sh, r); sh.uniforms.sfT = SF_FOLD;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSP, vSN; varying float vSK; varying vec2 vSM;' + (mv ? SF_MOVE : '') + (at ? ' attribute float sfK;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (mv ? 'transformed += sfD;' : 'vSM = vec2(0.0);') + '\nvSP = position; vSN = normal; vSK = ' + (at ? 'min(sfK, 1.0)' : '1.0') + ';').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (mv ? at ? 'if (sfK > 1.2) sfMove(objectNormal); else vSM = vec2(0.0);' : 'sfMove(objectNormal);' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <normalmap_pars_fragment>', '#include <normalmap_pars_fragment>\n' + SF_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 p = vSP / ${size.toFixed(1)}; float fw = max(length(fwidth(p)), 1e-5), k = ${amp.toFixed(2)} * clamp(0.02 / fw, 0.0, 1.0); if (fw < 0.025) { vec3 c0 = diffuseColor.rgb * 0.92; ${SF_KIND[kind]} diffuseColor.rgb = mix(diffuseColor.rgb, c0, smoothstep(0.012, 0.025, fw)); } else diffuseColor.rgb *= 0.92; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${kind === 'cloth' ? 'normal = normalize(normal - normalMatrix * sfG);' : 'if (sfH != 0.0) normal = sfBump(normal, sfH);'}`);
  };
  m.customProgramCacheKey = () => 'sf' + kind + amp + at + size + mv; m.needsUpdate = true; return m;
}
const gnMats = new Map();
function gnMat(c, kind, rough, metal = 0) { const k = c + kind + rough; if (!gnMats.has(k)) gnMats.set(k, surf(linMat(new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })), kind)); return gnMats.get(k); }

// ---- bricks ----
// a plate cut to a side silhouette [z, y], `w` thick across, with chamfered edges and holes
function gnCut(par, pts, w, mat, x = 0, bev = 0.0025, holes = []) {
  const path = q => { const s = new THREE.Path(); q.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y)); s.closePath(); return s; }, s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y)); s.holes = holes.map(path);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, w - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: bev > 0.005 ? 3 : 1, curveSegments: 4 }); g.translate(0, 0, -(w - bev * 2) / 2); g.rotateY(Math.PI / 2);
  return part(par, g, mat, x, 0, 0);
}
const gnBox = (par, w, h, d, mat, x, y, z, bev = 0.002) => gnCut(par, [[z - d / 2, y - h / 2], [z - d / 2, y + h / 2], [z + d / 2, y + h / 2], [z + d / 2, y - h / 2]], w, mat, x, Math.min(bev, w * 0.4, h * 0.4, d * 0.4));
const gnT = (par, r, z0, z1, y, mat, x = 0, r2 = r, seg = 16) => part(par, CYL(r2, r, Math.abs(z1 - z0), seg), mat, x, y, (z0 + z1) / 2, Math.PI / 2);   // r at the front end z0, r2 at the back end z1
const gnPin = (par, y, z, w, mat, r = 0.003) => tubeX(par, r, w, mat, 0, y, z, 8);
function gnRope(par, pts, r, mat, r1 = r) {   // a chain of rounded links: fingers, arms, guards
  for (let i = 0; i < pts.length; i++) {
    const ra = lerp(r, r1, i / (pts.length - 1)); part(par, new THREE.SphereGeometry(ra, 10, 8), mat, ...pts[i]); if (!i) continue;
    const a = V3(...pts[i - 1]), b = V3(...pts[i]), rb = lerp(r, r1, (i - 1) / (pts.length - 1)), o = part(par, CYL(ra, rb, a.distanceTo(b), 10), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); o.quaternion.setFromUnitVectors(V3(0, 1, 0), b.sub(a).normalize());
  }
}
// a curved magazine: it follows an arc from the well down and forward, with pressed ribs
function gnMag(par, z, y, len, w, thick, bend, tilt, mat, ribs = 3) {
  const F = [], B = [], C = []; let a = tilt, cz = z, cy = y; const n = 9;
  for (let i = 0; i <= n; i++) { C.push([cz, cy, a]); F.push([cz - Math.cos(a) * w / 2, cy + Math.sin(a) * w / 2]); B.push([cz + Math.cos(a) * w / 2, cy - Math.sin(a) * w / 2]); a += bend / n; cz -= Math.sin(a) * len / n; cy -= Math.cos(a) * len / n; }
  gnCut(par, [...F, ...B.reverse()], thick, mat, 0, 0.004);
  for (let k = 0; k < ribs; k++) { const o = lerp(-0.28, 0.28, ribs > 1 ? k / (ribs - 1) : 0.5) * w, P = C.slice(1, n).map(([q, v, t]) => [[q - Math.cos(t) * (o - 0.002), v + Math.sin(t) * (o - 0.002)], [q - Math.cos(t) * (o + 0.002), v + Math.sin(t) * (o + 0.002)]]); gnCut(par, [...P.map(q => q[0]), ...P.map(q => q[1]).reverse()], thick + 0.004, mat, 0, 0.001); }
  const e = C[n]; const q = part(par, BOX(thick + 0.004, 0.007, w + 0.006), mat, 0, e[1], e[0]); q.rotation.x = e[2];
}
const GN_Y = 0.0795;   // the line of sight over the barrel
function gnIron(w, zr, zf, base, S, ring) {   // the rear notch and the post in its guard
  for (const s of [-1, 1]) part(w, BOX(0.0055, 0.011, 0.004), S, s * 0.0052, GN_Y - 0.002, zr); part(w, BOX(0.018, 0.008, 0.005), S, 0, GN_Y - 0.0105, zr);
  part(w, BOX(0.0022, 0.02, 0.0022), S, 0, GN_Y - 0.01, zf); gnCut(w, [[zf + 0.028, base], [zf + 0.012, GN_Y - 0.022], [zf - 0.012, GN_Y - 0.022], [zf - 0.022, base]], 0.016, S);
  if (ring) for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(0.0155, 0.0022, 6, 9, 1.75); g.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI * 1.5 - 1.75); part(w, g, S, 0, GN_Y - 0.007, zf); }
}
function gnGuard(w, z0, z1, y, S, zt) { gnRope(w, [[0, y, z0], [0, y - 0.03, z0 + 0.006], [0, y - 0.034, (z0 + z1) / 2], [0, y - 0.03, z1 - 0.004], [0, y, z1]], 0.0026, S); gnRope(w, [[0, y, zt], [0, y - 0.013, zt - 0.003], [0, y - 0.024, zt - 0.009]], 0.0027, S); }
const gnGrip = (w, z, y, h, mat, S) => { gnCut(w, [[z - 0.024, y], [z + 0.022, y], [z + 0.03, y - 0.02], [z + 0.052, y - h], [z + 0.012, y - h - 0.006], [z - 0.012, y - 0.03]], 0.031, mat, 0, 0.008); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const o = part(w, BOX(0.0012, 0.0022, 0.03), S, s * 0.0158, y - 0.03 - i * 0.011, z + 0.012 + i * 0.0035); o.rotation.x = 0.3; } };
const gnBelt = (w, x0, y0, x1, y1, z, n) => { const br = gnMat(0xa8842f, 'metal', 0.3, 0.4); for (let i = 0; i < n; i++) { const k = i / (n - 1), x = lerp(x0, x1, k), y = lerp(y0, y1, k) + Math.sin(k * 3.14) * 0.014; gnT(w, 0.0062, z - 0.03, z + 0.03, y, br, x, 0.0062, 8); gnT(w, 0.002, z - 0.055, z - 0.03, y, gnMat(0x8a5a30, 'metal', 0.35, 0.4), x, 0.005, 8); gnBox(w, 0.013, 0.004, 0.022, gnMat(0x2a2a29, 'metal', 0.4, 0.3), x, y + 0.006, z + 0.006, 0.001); } };

// ---- the weapons. All along -Z, the bore at y 0.01, the pistol grip at z 0.12; returns the muzzle and where the left hand goes ----
function gnBuild(w, kind, side) {
  const S = gnMat(0x3d3d3b, 'metal', 0.38, 0.4), D = gnMat(0x252524, 'metal', 0.5, 0.3), L = gnMat(0x6d6e6c, 'metal', 0.25, 0.6), W = gnMat(kind === 'bur' ? 0x6a4526 : kind === 'svd' ? 0x74431f : side === 'sov' ? 0x67401f : 0x5f3e22, 'wood', 0.42), BK = gnMat(0x6a3018, 'paint', 0.34), PL_ = gnMat(0x2b2d2b, 'metal', 0.6), G = gnMat(0x40472f, 'paint', 0.6);
  const cut = (p, t, m, x, b, h) => gnCut(w, p, t, m, x, b, h), box = (...a) => gnBox(w, ...a), T = (...a) => gnT(w, ...a);
  const B = { ak: 0.45, aks: 0.24, rpk: 0.62, pkm: 0.62, svd: 0.66, bur: 0.62, m16: 0.5, car15: 0.3, fal: 0.54, m60: 0.62 }[kind] || 0.45, f = -0.2 - B; let lh = -0.29, lw = 0.024, ly = -0.028;
  const brake = (z, r, l) => { T(r, z - l, z, 0.01, D); for (let i = 0; i < 3; i++) T(r * 1.09, z - l + 0.008 + i * l * 0.28, z - l + 0.013 + i * l * 0.28, 0.01, S); T(r * 0.55, z - l - 0.0006, z - l, 0.01, gnMat(0x050505, 'paint', 1)); };
  if (kind === 'ak' || kind === 'aks' || kind === 'rpk') {
    cut([[0.2, -0.032], [0.2, 0.016], [0.185, 0.026], [-0.2, 0.026], [-0.2, -0.026], [-0.12, -0.034]], 0.034, S);
    { const g = CYL(0.0165, 0.0165, 0.29, 20); g.scale(1, 1, 0.95); part(w, g, S, 0, 0.026, 0.035, Math.PI / 2); for (const z of [-0.06, -0.02, 0.02]) { const r = CYL(0.0173, 0.0173, 0.005, 20); r.scale(1, 1, 0.95); part(w, r, S, 0, 0.026, z, Math.PI / 2); } }   // the dust cover with its ribs
    box(0.004, 0.016, 0.075, gnMat(0x080808, 'paint', 0.9), 0.0172, 0.022, -0.055); box(0.005, 0.012, 0.05, L, 0.0178, 0.022, -0.045); tubeX(w, 0.0045, 0.026, L, 0.03, 0.022, -0.075, 10); part(w, new THREE.SphereGeometry(0.0055, 10, 8), L, 0.043, 0.022, -0.075);   // port, bolt, handle
    cut([[0.075, 0.018], [0.08, 0.01], [-0.04, -0.012], [-0.055, -0.008], [-0.045, 0.0]], 0.003, D, 0.0195, 0.0006); for (const [y, z] of [[-0.02, 0.17], [-0.012, 0.1], [-0.02, 0.03], [-0.016, -0.14], [0.004, -0.17], [-0.022, -0.17]]) gnPin(w, y, z, 0.0365, D);   // the safety and the rivets
    cut([[-0.2, 0.0], [-0.2, 0.045], [-0.155, 0.056], [-0.125, 0.048], [-0.12, 0.02]], 0.028, S); cut([[-0.19, 0.056], [-0.105, 0.064], [-0.105, 0.0675], [-0.19, 0.061]], 0.013, D, 0, 0.0008); box(0.02, 0.006, 0.01, D, 0, 0.067, -0.13);
    const hz = kind === 'aks' ? -0.36 : -0.4;
    cut([[-0.2, -0.026], [-0.2, 0.014], [hz, 0.012], [hz, -0.014], [hz + 0.05, -0.027], [-0.26, -0.031]], 0.046, W, 0, 0.009); { const g = CYL(0.02, 0.02, hz === -0.4 ? 0.175 : 0.14, 18); g.scale(1.05, 1, 0.85); part(w, g, W, 0, 0.034, (hz - 0.2) / 2 - 0.0, Math.PI / 2); } for (const s of [-1, 1]) for (const z of [-0.27, -0.33]) box(0.002, 0.007, 0.034, D, s * 0.0215, 0.022, z);
    box(0.05, 0.05, 0.012, S, 0, -0.004, hz - 0.004); T(0.0115, hz - 0.05, hz, 0.036, S); cut([[hz - 0.075, -0.002], [hz - 0.09, 0.048], [hz - 0.055, 0.052], [hz - 0.035, 0.022], [hz - 0.035, -0.002]], 0.022, S);   // the gas block
    T(0.0088, f, -0.2, 0.01, S); if (kind !== 'aks') T(0.0028, f + 0.03, hz, -0.008, L); gnIron(w, -0.15, f + 0.055, 0.0, S, true);
    if (kind === 'aks') { gnT(w, 0.017, f - 0.05, f + 0.02, 0.01, S, 0, 0.014); T(0.021, f - 0.08, f - 0.05, 0.01, D, 0, 0.013); } else brake(f + 0.025, 0.0135, 0.08);
    gnMag(w, -0.055, -0.028, kind === 'rpk' ? 0.27 : 0.2, 0.066, 0.028, side === 'sov' ? 0.62 : 0.8, 0.02, side === 'sov' ? BK : S, 3); cut([[0.0, -0.034], [0.006, -0.058], [0.012, -0.058], [0.012, -0.034]], 0.014, D);   // magazine and its catch
    gnGuard(w, -0.005, 0.09, -0.032, D, 0.055); gnGrip(w, 0.115, -0.032, 0.095, side === 'sov' ? BK : W, D);
    if (kind === 'aks') { for (const y of [0.0, -0.075]) gnRope(w, [[-0.004, y * 0.25, 0.2], [-0.004, y, 0.43]], 0.0055, S); gnCut(w, [[0.425, 0.008], [0.44, 0.008], [0.445, -0.095], [0.43, -0.095]], 0.022, S); gnRope(w, [[-0.004, -0.035, 0.34], [-0.004, -0.002, 0.29]], 0.004, S); box(0.03, 0.05, 0.02, S, 0, -0.008, 0.205); }
    else { cut([[0.19, -0.032], [0.19, 0.016], [0.25, 0.013], [0.47, -0.004], [0.478, -0.118], [0.455, -0.124], [0.36, -0.076], [0.24, -0.034]], 0.036, W, 0, 0.01); cut([[0.474, -0.002], [0.483, -0.004], [0.491, -0.119], [0.481, -0.123]], 0.037, S); box(0.0385, 0.012, 0.05, D, 0, 0.002, 0.225, 0.001); gnRope(w, [[-0.02, -0.05, 0.36], [-0.026, -0.058, 0.375], [-0.02, -0.066, 0.39]], 0.0022, S); }
    if (kind === 'rpk') for (const s of [-1, 1]) { gnRope(w, [[s * 0.008, -0.004, f + 0.11], [s * 0.018, -0.022, f + 0.34]], 0.0045, S); box(0.014, 0.004, 0.03, S, s * 0.019, -0.026, f + 0.35); }
  } else if (kind === 'svd' || kind === 'bur') {
    const e = kind === 'bur';
    cut([[0.17, -0.03], [0.17, 0.022], [-0.19, 0.028], [-0.19, -0.028]], 0.034, S); T(0.0085, f, -0.18, 0.01, S, 0, 0.012);
    if (e) {   // the old Lee-Enfield: wood to the muzzle, bolt, brass
      cut([[0.02, -0.036], [0.02, 0.0], [-0.1, 0.004], [f + 0.06, 0.006], [f + 0.06, -0.014], [-0.24, -0.033]], 0.042, W, 0, 0.011); { const g = CYL(0.0165, 0.017, B - 0.13, 18); part(w, g, W, 0, 0.018, -0.2 - (B - 0.13) / 2 + 0.02, Math.PI / 2); }
      for (const z of [-0.42, f + 0.24, f + 0.07]) { const g = CYL(0.0245, 0.0245, 0.016, 20); g.scale(0.94, 1, 1.05); part(w, g, S, 0, 0.004, z, Math.PI / 2); } box(0.03, 0.03, 0.022, S, 0, 0.006, f + 0.045);
      T(0.0105, 0.0, 0.17, 0.034, L); T(0.013, 0.165, 0.2, 0.034, S); gnRope(w, [[0.012, 0.034, 0.13], [0.035, 0.012, 0.135], [0.046, -0.012, 0.142]], 0.0052, L); part(w, new THREE.SphereGeometry(0.011, 12, 10), L, 0.048, -0.02, 0.144); box(0.032, 0.055, 0.085, S, 0, -0.058, -0.035); gnIron(w, -0.12, f + 0.045, 0.02, S, true); box(0.024, 0.03, 0.05, S, 0, 0.05, -0.12);
      cut([[0.02, -0.036], [0.02, -0.002], [0.17, 0.006], [0.21, -0.012], [0.26, -0.012], [0.5, -0.03], [0.508, -0.14], [0.49, -0.144], [0.3, -0.082], [0.2, -0.072], [0.14, -0.04]], 0.038, W, 0, 0.012); cut([[0.503, -0.028], [0.512, -0.03], [0.52, -0.141], [0.511, -0.146]], 0.039, gnMat(0x9c7a30, 'metal', 0.35, 0.4)); part(w, CYL(0.012, 0.012, 0.003, 14), gnMat(0xa8842f, 'metal', 0.35, 0.4), 0.02, -0.07, 0.42, 0, 0, Math.PI / 2); gnGuard(w, 0.0, 0.1, -0.036, S, 0.06); lh = -0.3; ly = -0.034;
    } else {
      { const g = CYL(0.018, 0.018, 0.3, 20); g.scale(1, 1, 1.1); part(w, g, S, 0, 0.026, 0.01, Math.PI / 2); } box(0.004, 0.016, 0.07, D, 0.0175, 0.02, -0.06); tubeX(w, 0.0045, 0.024, L, 0.03, 0.02, -0.08, 10);
      for (const s of [-1, 1]) cut([[-0.19, -0.03], [-0.19, 0.03], [-0.47, 0.024], [-0.47, -0.016], [-0.36, -0.03]], 0.02, W, s * 0.0125, 0.006, [0, 1, 2, 3].map(i => [[-0.27 - i * 0.045, 0.002], [-0.262 - i * 0.045, 0.012], [-0.292 - i * 0.045, 0.012], [-0.3 - i * 0.045, 0.002]])); box(0.046, 0.05, 0.012, S, 0, 0.0, -0.475);
      T(0.007, -0.53, -0.47, 0.034, S); cut([[-0.56, 0.0], [-0.56, 0.042], [-0.52, 0.046], [-0.505, 0.0]], 0.02, S); brake(f + 0.02, 0.0125, 0.1); gnIron(w, -0.16, f + 0.06, 0.0, S, true);
      box(0.028, 0.075, 0.078, S, 0, -0.065, -0.05); for (const s of [-1, 1]) for (const z of [-0.07, -0.05, -0.03]) box(0.002, 0.06, 0.005, S, s * 0.0145, -0.065, z, 0.0008); gnGuard(w, 0.0, 0.09, -0.032, D, 0.055);
      cut([[0.09, -0.03], [0.165, -0.03], [0.17, 0.018], [0.24, 0.012], [0.49, -0.006], [0.497, -0.12], [0.47, -0.126], [0.18, -0.122], [0.135, -0.128], [0.118, -0.05]], 0.034, W, 0, 0.009, [[[0.2, -0.018], [0.2, -0.045], [0.17, -0.09], [0.195, -0.1], [0.44, -0.1], [0.44, -0.028]]]); cut([[0.49, -0.004], [0.5, -0.006], [0.507, -0.121], [0.496, -0.126]], 0.036, D); { const g = CYL(0.017, 0.017, 0.13, 14); g.scale(1.1, 1, 0.8); part(w, g, D, 0, 0.018, 0.33, Math.PI / 2 + 0.06); }
      T(0.0155, -0.14, 0.12, 0.1, PL_); T(0.0225, -0.24, -0.14, 0.1, PL_, 0, 0.0165, 20); T(0.019, 0.12, 0.17, 0.1, PL_, 0, 0.022, 20); T(0.0195, -0.2406, -0.238, 0.1, gnMat(0x26405a, 'skin', 0.1, 0.4), 0, 0.0195, 20); box(0.03, 0.03, 0.05, PL_, 0, 0.1, -0.02); T(0.012, -0.034, -0.006, 0.0, PL_, 0, 0.012, 14).position.set(0, 0.123, -0.02); tubeX(w, 0.012, 0.03, PL_, -0.022, 0.1, -0.02, 14); box(0.012, 0.055, 0.09, D, -0.02, 0.058, -0.01);   // the PSO-1 on its rail
      lh = -0.34; ly = -0.03;
    }
  } else if (kind === 'm16' || kind === 'car15') {
    const c = kind === 'car15', hz = c ? -0.38 : -0.47;
    cut([[0.17, 0.0], [0.17, 0.036], [0.13, 0.04], [-0.18, 0.04], [-0.18, 0.0]], 0.032, S); cut([[0.175, -0.012], [0.175, 0.002], [-0.1, 0.002], [-0.105, -0.06], [-0.02, -0.066], [-0.015, -0.03], [0.1, -0.03]], 0.028, S);
    box(0.004, 0.018, 0.062, D, 0.0165, 0.018, -0.05); cut([[-0.082, 0.004], [-0.082, 0.007], [-0.02, 0.007], [-0.02, 0.004]], 0.006, S, 0.018, 0.0006); part(w, CYL(0.0075, 0.0075, 0.022, 12), S, 0.02, 0.026, 0.055, Math.PI / 2 - 0.4, 0, -0.5); box(0.03, 0.007, 0.03, D, 0, 0.04, 0.155); for (const [y, z] of [[-0.018, 0.16], [-0.012, 0.06], [-0.012, 0.03], [-0.008, -0.09]]) gnPin(w, y, z, 0.031, D);
    cut([[0.115, 0.036], [0.125, 0.07], [-0.09, 0.07], [-0.125, 0.036]], 0.018, S, 0, 0.003, [[[0.085, 0.043], [0.088, 0.058], [-0.085, 0.058], [-0.1, 0.043]]]);   // the carrying handle, open under the hand
    for (const s of [-1, 1]) cut([[0.115, 0.066], [0.11, 0.088], [0.08, 0.09], [0.07, 0.066]], 0.004, S, s * 0.0095, 0.0008); { const g = new THREE.TorusGeometry(0.0042, 0.0016, 6, 16); part(w, g, S, 0, GN_Y, 0.095); } box(0.004, 0.008, 0.004, S, 0, 0.0715, 0.095); part(w, CYL(0.007, 0.007, 0.005, 12), S, 0.014, 0.078, 0.092, 0, 0, Math.PI / 2);
    gnT(w, 0.024, hz, -0.2, 0.012, PL_, 0, 0.03, 20); T(0.033, -0.205, -0.183, 0.012, S, 0, 0.03, 20); T(0.026, hz - 0.008, hz, 0.012, S, 0, 0.026, 20); for (let i = 0; i < (c ? 8 : 13); i++) { const z = -0.222 - i * 0.0195, r = lerp(0.0308, 0.0252, (-0.2 - z) / (-0.2 - hz)); T(r, z - 0.004, z + 0.004, 0.012, PL_, 0, r, 20); }
    T(0.0082, f, hz, 0.01, S); T(0.0115, f - 0.045, f, 0.01, D); for (let i = 0; i < 6; i++) { const a = i * 1.047; box(0.002, 0.002, 0.03, gnMat(0x050505, 'paint', 1), Math.cos(a) * 0.0113, 0.01 + Math.sin(a) * 0.0113, f - 0.024, 0.0004); }
    cut([[hz - 0.01, 0.0], [hz - 0.045, 0.066], [hz - 0.06, 0.068], [hz - 0.068, 0.0]], 0.013, S, 0, 0.002, [[[hz - 0.028, 0.02], [hz - 0.046, 0.05], [hz - 0.055, 0.05], [hz - 0.057, 0.02]]]); part(w, BOX(0.0022, 0.016, 0.0022), S, 0, GN_Y - 0.008, hz - 0.053); for (const s of [-1, 1]) part(w, BOX(0.002, 0.018, 0.008), S, s * 0.0085, GN_Y - 0.008, hz - 0.053); gnRope(w, [[0, -0.004, hz - 0.03], [0, -0.014, hz - 0.036], [0, -0.004, hz - 0.045]], 0.002, S);
    gnMag(w, -0.06, -0.05, 0.15, 0.06, 0.023, 0.24, 0.06, gnMat(0x55575a, 'metal', 0.45, 0.4), 3); gnGuard(w, -0.012, 0.09, -0.028, S, 0.05); gnGrip(w, 0.115, -0.028, 0.09, PL_, D);
    if (c) { T(0.014, 0.17, 0.36, 0.016, S); cut([[0.29, 0.036], [0.42, 0.036], [0.425, -0.09], [0.405, -0.092], [0.36, -0.03], [0.29, -0.012]], 0.034, PL_, 0, 0.006); } else { cut([[0.17, 0.034], [0.44, 0.034], [0.447, -0.092], [0.425, -0.096], [0.17, -0.014]], 0.034, PL_, 0, 0.008); cut([[0.442, 0.034], [0.452, 0.034], [0.459, -0.092], [0.449, -0.096]], 0.035, D); }
    lh = c ? -0.29 : -0.32; lw = 0.029; ly = -0.016;
  } else if (kind === 'fal') {
    cut([[0.18, -0.02], [0.18, 0.03], [0.14, 0.038], [-0.19, 0.038], [-0.19, -0.022], [-0.01, -0.03]], 0.034, S); cut([[0.18, -0.03], [0.18, -0.016], [0.0, -0.026], [0.02, -0.044]], 0.03, S); box(0.004, 0.018, 0.075, D, 0.0175, 0.022, -0.045); tubeX(w, 0.005, 0.025, S, -0.028, 0.026, -0.1, 10); for (const [y, z] of [[-0.012, 0.15], [-0.018, 0.05], [0.0, -0.16]]) gnPin(w, y, z, 0.036, D);
    cut([[-0.19, -0.03], [-0.19, 0.026], [-0.46, 0.022], [-0.46, -0.012], [-0.4, -0.026]], 0.046, PL_, 0, 0.01); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(0.003, 0.004, 0.18, D, s * 0.0228, 0.012 - i * 0.006, -0.32, 0.0008);
    T(0.01, -0.54, -0.18, 0.038, S); cut([[-0.57, 0.0], [-0.57, 0.05], [-0.53, 0.05], [-0.515, 0.0]], 0.022, S); T(0.009, f, -0.45, 0.01, S); T(0.0125, f - 0.07, f + 0.02, 0.01, D); for (let i = 0; i < 4; i++) T(0.0132, f - 0.062 + i * 0.018, f - 0.056 + i * 0.018, 0.01, S);
    gnIron(w, 0.13, -0.545, 0.04, S, true); gnMag(w, -0.06, -0.024, 0.145, 0.072, 0.03, 0.1, 0.05, S, 2); gnGuard(w, -0.01, 0.09, -0.028, S, 0.05); gnGrip(w, 0.115, -0.03, 0.09, PL_, D);
    cut([[0.17, -0.02], [0.17, 0.03], [0.47, 0.004], [0.48, -0.115], [0.455, -0.12], [0.36, -0.07]], 0.037, PL_, 0, 0.009); cut([[0.475, 0.004], [0.488, 0.003], [0.498, -0.115], [0.484, -0.12]], 0.038, D); gnRope(w, [[-0.026, 0.03, -0.13], [-0.03, -0.002, -0.12], [-0.03, -0.004, -0.02], [-0.026, 0.028, -0.01]], 0.0035, S); lh = -0.32;
  } else {   // the machine guns
    const m = kind === 'm60';
    cut([[0.2, -0.045], [0.2, 0.03], [0.16, 0.04], [-0.2, 0.036], [-0.2, -0.045], [-0.05, -0.052]], m ? 0.056 : 0.05, S); cut([[0.13, 0.03], [0.12, 0.054], [-0.13, 0.058], [-0.16, 0.034]], 0.052, S, 0, 0.005); for (let i = 0; i < 3; i++) box(0.04, 0.003, 0.05, S, 0, 0.0585, -0.09 + i * 0.075, 0.001); box(0.056, 0.012, 0.09, D, 0, 0.022, -0.05); for (const [y, z] of [[-0.03, 0.16], [-0.03, 0.05], [-0.03, -0.09], [0.01, -0.17], [-0.03, -0.17], [0.018, 0.16]]) gnPin(w, y, z, m ? 0.059 : 0.053, D, 0.0036); tubeX(w, 0.006, 0.03, L, 0.036, -0.012, -0.02, 10);
    gnT(w, 0.0125, f, -0.2, 0.012, S, 0, 0.0175, 18); if (!m) for (let i = 0; i < 6; i++) { const a = i * 1.047; box(0.0025, 0.0025, 0.3, D, Math.cos(a) * 0.0155, 0.012 + Math.sin(a) * 0.0155, -0.4, 0.0006); } T(0.011, m ? -0.62 : -0.68, -0.2, -0.026, S); T(0.016, m ? -0.62 : -0.68, m ? -0.56 : -0.62, -0.026, S); box(0.02, 0.05, 0.03, S, 0, -0.008, m ? -0.59 : -0.65);
    T(0.02, f - 0.05, f + 0.005, 0.012, D, 0, 0.0145, 16); T(0.021, f - 0.058, f - 0.05, 0.012, S);
    gnIron(w, m ? -0.13 : -0.17, f + 0.05, 0.012, S, !m); box(0.02, 0.02, 0.04, S, 0, 0.062, m ? -0.13 : -0.17);
    for (const s of [-1, 1]) { gnRope(w, [[s * 0.012, -0.012, f + 0.08], [s * 0.022, -0.045, f + 0.33]], 0.0062, S); box(0.022, 0.006, 0.034, S, s * 0.024, -0.05, f + 0.345); }   // the bipod, folded back
    if (m) { cut([[-0.2, -0.048], [-0.2, 0.0], [-0.47, 0.0], [-0.47, -0.036]], 0.066, PL_, 0, 0.012); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) box(0.004, 0.02, 0.014, D, s * 0.032, -0.016, -0.24 - i * 0.034); cut([[0.2, -0.05], [0.2, 0.034], [0.46, 0.036], [0.47, -0.08], [0.44, -0.086], [0.3, -0.045]], 0.052, PL_, 0, 0.012); gnRope(w, [[0.02, 0.02, -0.24], [0.045, 0.06, -0.25], [0.045, 0.062, -0.36]], 0.006, S); }
    else { cut([[0.2, -0.04], [0.2, 0.026], [0.47, 0.008], [0.48, -0.12], [0.45, -0.126], [0.3, -0.055]], 0.04, W, 0, 0.01, [[[0.27, -0.006], [0.41, -0.012], [0.415, -0.062], [0.33, -0.03]]]); cut([[0.474, 0.008], [0.485, 0.007], [0.495, -0.12], [0.482, -0.126]], 0.041, S); gnRope(w, [[0.018, 0.02, -0.27], [0.04, 0.052, -0.28]], 0.005, S); gnRope(w, [[0.04, 0.052, -0.28], [0.04, 0.054, -0.38]], 0.0105, W); }
    gnCut(w, [[-0.125, -0.055], [-0.125, -0.185], [0.055, -0.185], [0.055, -0.055]], 0.088, G, -0.03, 0.006); for (const z of [-0.08, 0.01]) gnBox(w, 0.091, 0.105, 0.012, G, -0.03, -0.12, z); gnBox(w, 0.092, 0.012, 0.184, G, -0.03, -0.066, -0.035); gnRope(w, [[-0.03, -0.052, -0.1], [-0.03, -0.03, -0.08], [-0.03, -0.03, 0.01], [-0.03, -0.052, 0.03]], 0.003, D);
    gnBelt(w, -0.075, -0.03, -0.03, 0.022, -0.05, 6); gnGuard(w, 0.0, 0.095, -0.048, D, 0.055); gnGrip(w, 0.12, -0.045, 0.09, m ? PL_ : W, D); lh = m ? -0.33 : -0.27; ly = m ? -0.046 : -0.044; lw = m ? 0.034 : 0.027;
  }
  return { f, lh, lw, ly };
}
// ---- hands: a palm, four fingers and a thumb round the grip, the wrist going into a sleeve ----
function gnArms(w, R, L, sleeve, skin) {
  const nail = gnMat(0xc9a48c, 'skin', 0.4), ell = (x, y, z, a, b, c, m, rx = 0, ry = 0, rz = 0) => { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(a, b, c); return part(w, g, m, x, y, z, rx, ry, rz); };
  const arm = (p, q, r0, r1) => { const a = V3(...p), b = V3(...q), d = b.clone().sub(a), n = d.clone().normalize(), Q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), at = (k, g, m) => { const o = part(w, g, m, a.x + d.x * k, a.y + d.y * k, a.z + d.z * k); o.quaternion.copy(Q); return o; }, l = d.length();
    at(0.08, CYL(0.026, 0.024, l * 0.2, 14), skin); const g = CYL(r1, r0, l * 0.86, 18, 1); at(0.57, g, sleeve); at(0.16, new THREE.TorusGeometry(r0 * 0.96, 0.007, 8, 20).rotateX(Math.PI / 2), sleeve); at(0.21, CYL(r0 * 1.06, r0 * 1.05, 0.034, 18), sleeve); for (const [k, e] of [[0.34, 0.006], [0.45, 0.009], [0.58, 0.007], [0.72, 0.01]]) { const t = new THREE.TorusGeometry(lerp(r0, r1, k) * 0.97, e, 7, 20).rotateX(Math.PI / 2 + (k * 7 % 1 - 0.5) * 0.7); at(k, t, sleeve); } };   // wrist, cuff, folds
  if (R) {   // the right hand on a pistol grip at R = [x, y, z] (the top of the grip)
    const [x, y, z] = R; ell(x + 0.016, y - 0.045, z + 0.032, 0.0185, 0.042, 0.034, skin, -0.25); ell(x + 0.006, y - 0.024, z + 0.05, 0.022, 0.026, 0.02, skin);
    for (let i = 0; i < 3; i++) { const v = y - 0.036 - i * 0.0205, u = z + i * 0.006, r = 0.0098 - i * 0.0006; gnRope(w, [[x + 0.026, v + 0.003, u + 0.03], [x + 0.027, v, u - 0.004], [x + 0.012, v - 0.001, u - 0.026], [x - 0.012, v - 0.002, u - 0.025], [x - 0.024, v - 0.003, u - 0.004]], r, skin, r * 0.84); }
    gnRope(w, [[x + 0.026, y - 0.014, z + 0.022], [x + 0.027, y - 0.012, z - 0.022], [x + 0.016, y - 0.013, z - 0.052], [x + 0.001, y - 0.015, z - 0.062]], 0.0095, skin, 0.0078); gnRope(w, [[x + 0.012, y - 0.01, z + 0.05], [x - 0.014, y - 0.006, z + 0.04], [x - 0.026, y - 0.012, z + 0.012], [x - 0.026, y - 0.016, z - 0.012]], 0.0115, skin, 0.009); ell(x - 0.0335, y - 0.014, z - 0.012, 0.0025, 0.006, 0.008, nail);
    arm([x + 0.02, y - 0.062, z + 0.058], [x + 0.1, y - 0.21, z + 0.42], 0.041, 0.056);
  }
  if (L) {   // the left hand under a fore-end: L = [x, y of its underside, z, half width]
    const [x, y, z, h] = L; ell(x - 0.004, y - 0.015, z + 0.004, h + 0.012, 0.015, 0.046, skin); ell(x - h * 0.7, y - 0.012, z + 0.03, 0.02, 0.018, 0.028, skin);
    for (let i = 0; i < 4; i++) { const u = z - 0.034 + i * 0.0205, r = 0.0094 - (i === 3 ? 0.0012 : 0); gnRope(w, [[x + h * 0.3, y - 0.016, u], [x + h + 0.007, y - 0.008, u - 0.002], [x + h + 0.0095, y + 0.018, u - 0.004], [x + h + 0.001, y + 0.036 - (i === 3 ? 0.008 : 0), u - 0.005]], r, skin, r * 0.84); ell(x + h + 0.0075, y + 0.036 - (i === 3 ? 0.008 : 0), u - 0.005, 0.0024, 0.0065, 0.0055, nail); }
    gnRope(w, [[x - h * 0.8, y - 0.012, z + 0.03], [x - h - 0.009, y + 0.006, z + 0.014], [x - h - 0.007, y + 0.028, z - 0.008], [x - h - 0.003, y + 0.038, z - 0.026]], 0.0115, skin, 0.0088);
    arm([x - 0.014, y - 0.022, z + 0.044], [x - 0.17, y - 0.24, z + 0.44], 0.041, 0.057);
  }
}
const gnSkin = side => gnMat(side === 'sov' ? 0xc99574 : 0xa87552, 'skin', 0.62), gnSleeve = (side, m) => m || gnMat(side === 'sov' ? SOLD.sov.body : 0x6f6252, 'cloth', 0.95);
buildViewGun = function (side, kind = 'ak', sleeveMat = null) {
  const g = new THREE.Group(), w = grp(g), q = gnBuild(w, kind, side); gnArms(w, [0, -0.034, 0.115], [0, q.ly, q.lh, q.lw], gnSleeve(side, sleeveMat), gnSkin(side)); bake(w);
  return { g, w, muz: mark(w, 'muzzle', 0, 0.01, q.f - 0.06) };
};
// the launchers keep their shape and get surfaces, small parts and hands
const gnLathe = (par, pts, mat, z, seg = 22) => part(par, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat, 0, 0, z, -Math.PI / 2);   // y of the profile points forward
buildViewRPG = function () {
  const g = new THREE.Group(), w = grp(g), S = gnMat(0x272725, 'metal', 0.42, 0.4), O = gnMat(0x3c4230, 'paint', 0.6), W = gnMat(0x6b4426, 'wood', 0.5), D = gnMat(0x161616, 'paint', 0.6);
  gnT(w, 0.0205, -0.5, 0.42, 0, S, 0, 0.0205, 22); for (const z of [-0.47, -0.3, 0.2, 0.4]) gnT(w, 0.024, z - 0.008, z + 0.008, 0, S, 0, 0.024, 22); gnLathe(w, [[0.021, -0.4], [0.03, -0.44], [0.036, -0.5], [0.05, -0.56], [0.052, -0.565], [0.046, -0.56], [0.03, -0.5]], S, 0);
  gnLathe(w, [[0.021, 0.12], [0.031, 0.105], [0.0335, 0.06], [0.0335, -0.12], [0.031, -0.165], [0.021, -0.18]], W, 0); for (const z of [-0.06, 0.08]) gnT(w, 0.0345, z - 0.006, z + 0.006, 0, S, 0, 0.0345, 22);
  gnGrip(w, 0.04, -0.03, 0.085, W, D); gnBox(w, 0.026, 0.03, 0.07, S, 0, -0.032, 0.02); gnGuard(w, -0.045, 0.03, -0.034, S, 0.0); gnGrip(w, 0.19, -0.022, 0.07, W, D);
  gnBox(w, 0.035, 0.05, 0.08, D, -0.05, 0.045, -0.1); gnT(w, 0.014, -0.19, -0.14, 0.055, D, -0.05, 0.012); gnT(w, 0.016, -0.06, 0.0, 0.055, D, -0.05, 0.0185); gnBox(w, 0.02, 0.012, 0.09, S, -0.03, 0.022, -0.1); gnBox(w, 0.004, 0.045, 0.01, S, 0, 0.04, -0.34); gnBox(w, 0.004, 0.045, 0.01, S, 0, 0.04, -0.18);   // the PGO-7 and the folding irons
  const h = grp(w, 0, 0, -0.5); gnLathe(h, [[0, 0.52], [0.007, 0.515], [0.009, 0.49], [0.012, 0.47], [0.03, 0.42], [0.0405, 0.34], [0.0425, 0.29], [0.041, 0.25], [0.03, 0.17], [0.0195, 0.1], [0.0195, -0.02]], O, 0, 26); for (const z of [0.29, 0.25, 0.1]) gnT(h, z > 0.2 ? 0.0432 : 0.0215, -z - 0.004, -z + 0.004, 0, S, 0, z > 0.2 ? 0.0432 : 0.0215, 26); for (let i = 0; i < 6; i++) { const a = i * 1.047; part(h, CYL(0.0035, 0.0035, 0.012, 8), D, Math.cos(a) * 0.022, Math.sin(a) * 0.022, -0.13, Math.PI / 2); }
  bake(h); h.userData.keep = true; gnArms(w, [0, -0.034, 0.04], [0, -0.032, -0.09, 0.03], gnSleeve('sov', PL.camo ? camoMat(PL.camo) : null), gnSkin('sov')); bake(w); return { g, w, head: h, muz: mark(w, 'muzzle', 0, 0, -0.55) };
};
const gnDress = (f, R, L, more) => function (...a) {
  const V = f(...a), muj = f.name.includes('CG') || PL.side === 'muj', x = grp(V.w); if (more) more(x); gnArms(x, R, L, gnSleeve(muj ? 'muj' : 'sov', PL.camo ? camoMat(PL.camo) : null), gnSkin(muj ? 'muj' : 'sov')); bake(x);
  V.w.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); return V;
};
{ const S = gnMat(0x262624, 'metal', 0.42, 0.4), D = gnMat(0x161616, 'paint', 0.6), O = gnMat(0x474f35, 'paint', 0.6);
  buildViewCG = gnDress(buildViewCG, [0, -0.05, 0.045], [0, -0.057, -0.26, 0.052], w => { for (const z of [-0.42, -0.3, 0.14, 0.36]) gnT(w, 0.0585, z - 0.007, z + 0.007, 0, S, 0, 0.0585, 24); gnGuard(w, -0.05, 0.03, -0.05, S, 0.0); gnT(w, 0.017, -0.24, -0.02, 0.062, D, -0.078, 0.014); gnT(w, 0.021, -0.27, -0.24, 0.062, D, -0.078, 0.018); gnBox(w, 0.02, 0.035, 0.05, S, 0.06, -0.01, 0.42); gnRope(w, [[0.03, -0.055, -0.38], [0.02, -0.2, -0.1], [0.03, -0.055, 0.34]], 0.004, D); });
  buildViewStinger = gnDress(buildViewStinger, [0, -0.045, 0.09], [0, -0.05, -0.34, 0.045], w => { for (const z of [-0.8, -0.5, -0.2, 0.3, 0.58]) gnT(w, 0.049, z - 0.012, z + 0.012, 0, D, 0, 0.049, 24); gnGuard(w, 0.0, 0.08, -0.05, S, 0.05); gnBox(w, 0.03, 0.05, 0.12, O, -0.05, 0.055, -0.06); gnBox(w, 0.004, 0.05, 0.006, S, -0.05, 0.1, -0.12); gnBox(w, 0.004, 0.05, 0.006, S, -0.05, 0.1, 0.0); gnT(w, 0.024, -0.16, -0.1, -0.085, S, 0.05, 0.024); });
  buildViewATGM = gnDress(buildViewATGM, [0, -0.06, -0.07], [0, -0.064, -0.34, 0.06], w => { for (const z of [-0.45, -0.2, 0.05, 0.3]) gnT(w, 0.066, z - 0.008, z + 0.008, 0, D, 0, 0.066, 24); gnGuard(w, -0.16, -0.08, -0.06, S, -0.12); gnBox(w, 0.05, 0.05, 0.16, D, -0.085, 0.075, -0.3); }); }
// ---- the entrenching shovel: a dished five-sided blade with a ground edge, a riveted socket, an ash handle with a knob ----
const SPADE_W = [[0, 0.066], [0.05, 0.074], [0.62, 0.077], [0.78, 0.066], [0.92, 0.036], [1, 0.006]];   // half width along the blade
function gnSpade(w, L = 0.34) {   // the handle lies along z round 0, the blade forward (-z), its hollow side up; returns where the blade begins
  const W = gnMat(0x9a7142, 'wood', 0.55), S = gnMat(0x3b4136, 'paint', 0.5, 0.3), E = gnMat(0xb4b6b0, 'metal', 0.28, 0.6), z0 = -L / 2 - 0.05, len = 0.2;
  const wd = v => { for (let i = 1; i < SPADE_W.length; i++) if (v <= SPADE_W[i][0]) { const [a, p] = SPADE_W[i - 1], [b, q] = SPADE_W[i]; return lerp(p, q, (v - a) / (b - a)); } return 0; };
  const dish = (u, v) => 0.017 * u * u * (1 - v * 0.55) + 0.012 * v * v - 0.006 - 0.004 * Math.exp(-u * u * 40) * (1 - v);   // curled sides, a rib down the middle
  const sheet = (u0, u1, v0, v1, nu, nv, dy, mat, flip) => { const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = lerp(u0, u1, i / nu), v = lerp(v0, v1, j / nv); p.push(u * wd(v), dish(u, v) + dy, z0 - v * len); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); part(w, g, mat); };
  sheet(-1, 1, 0, 1, 16, 22, 0.0012, S); sheet(-1, 1, 0, 1, 16, 22, -0.0012, S, true);
  for (const s of [[-1, -0.9, 0.3, 0.8], [0.9, 1, 0.3, 0.8], [-1, 1, 0.8, 1]]) { sheet(...s, 8, 10, 0.0018, E); sheet(...s, 8, 10, -0.0018, E, true); }   // worn bright by the ground
  gnRope(w, [[-0.066, 0.011, z0], [-0.03, 0.001, z0 + 0.002], [0.03, 0.001, z0 + 0.002], [0.066, 0.011, z0]], 0.0035, S);   // the turned edge you put your foot on
  { const g = CYL(0.0195, 0.0165, 0.13, 20); part(w, g, S, 0, 0, z0 + 0.055, Math.PI / 2); const t = new THREE.SphereGeometry(1, 16, 10); t.scale(0.0165, 0.0075, 0.075); part(w, t, S, 0, -0.002, z0 - 0.02); } for (const z of [0.045, 0.095]) part(w, CYL(0.0045, 0.0045, 0.043, 10), E, 0, 0, z0 + z, 0, 0, Math.PI / 2);
  gnLathe(w, [[0.0165, -z0 - 0.1], [0.0168, 0.05], [0.0155, 0], [0.0165, -L / 2 + 0.03], [0.0195, -L / 2 - 0.01], [0.0255, -L / 2 - 0.03], [0.026, -L / 2 - 0.045], [0.018, -L / 2 - 0.058], [0, -L / 2 - 0.061]], W, 0, 20);
  return z0;
}
const _gnDigViews = digViewModels;
digViewModels = function (side) {
  _gnDigViews(side); const g = VIEW.shovel; g.clear();
  const w = grp(g), z0 = gnSpade(w); bake(w);
  const sl = gnSleeve(side, PL.camo ? camoMat(PL.camo) : null), sk = gnSkin(side), l = grp(g), r = grp(g);
  gnArms(l, null, [0, -0.014, -0.075, 0.0165], sl, sk); bake(l); gnArms(r, null, [0, -0.014, 0.125, 0.0165], sl, sk); bake(r); r.scale.x = -1;   // the right hand is the left one mirrored
  const d = new THREE.SphereGeometry(1, 14, 9), P = d.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = 1 + 0.16 * Math.sin(x * 9 + z * 5) + 0.12 * Math.sin(z * 13 + y * 7); P.setXYZ(i, x * 0.056 * n, Math.max(-0.1, y) * 0.04 * n, z * 0.072 * n); } d.computeVertexNormals();
  g.userData.dirt = part(g, d, DIG_MAT.heap, 0, 0.004, z0 - 0.095); g.userData.dirt.visible = false;
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } });
};
sapShovel = function (m) {   // the sappers dig with the same one
  if (!m.sapSh) { const g = m.sapSh = new THREE.Group(), w = grp(g); gnSpade(w, 0.5); w.rotation.x = -Math.PI / 2; w.scale.setScalar(1.15); bake(w); m.torso.add(g); g.position.set(0.02, 0.18, -0.42); }
  return m.sapSh;
};
// a soldier near the camera carries the real thing instead of the rough shape
const _gnMan = manMore, GN_AI = { ak: 'ak', akm: 'ak', pkm: 'pkm', svd: 'svd', bur: 'bur' };
manMore = function (o) {
  const kind = o.side === 'muj' ? { ak: 'm16', pkm: 'm60', svd: 'svd', bur: 'bur' }[o.weapon] : GN_AI[o.weapon];
  if (kind && o.gun) { for (const c of [...o.gun.children]) if (c.isMesh) o.gun.remove(c); gnBuild(o.gun, kind, o.side); }
  _gnMan(o);
};

// ---- a paratrooper's head: a helmet in a netted camouflage cover, black goggles, a neck gaiter up to the nose ----
const VDV_TEX = canvasTex(1024, 512, (c, W, H) => {
  let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#6d6f45'; c.fillRect(0, 0, W, H);
  for (const [col, n, z] of [['#444a2b', 46, 46], ['#8e8456', 34, 36], ['#2f3320', 30, 26], ['#5a4a30', 20, 24]]) for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; c.fillStyle = col; for (const o of [-W, 0, W]) { c.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, q = z * (0.45 + r() * 0.8); c.lineTo(x + o + Math.cos(a) * q * 1.5, y + Math.sin(a) * q); } c.closePath(); c.fill(); } }
  c.globalAlpha = 0.16; for (let y = 0; y < H; y += 3) { c.fillStyle = y % 2 ? '#000' : '#fff'; c.fillRect(0, y, W, 1); } for (let x = 0; x < W; x += 3) { c.fillStyle = x % 2 ? '#000' : '#fff'; c.fillRect(x, 0, 1, H); } c.globalAlpha = 1;   // the weave
  c.lineWidth = 3.5; for (const [d, col] of [[2, 'rgba(0,0,0,.45)'], [0, 'rgba(120,112,72,.9)']]) { c.strokeStyle = col; for (let i = -H; i < W + H; i += 34) { c.beginPath(); c.moveTo(i + d, d); c.lineTo(i + H + d, H + d); c.moveTo(i + H + d, d); c.lineTo(i + d, H + d); c.stroke(); } }   // the net
  for (let i = 0; i < 150; i++) { c.fillStyle = r() < 0.5 ? '#3a4024' : '#77704a'; c.save(); c.translate(r() * W, r() * H); c.rotate(r() * 3); c.fillRect(-13, -3, 26, 6); c.restore(); }   // rag strips tied into it
  for (const x of [0, 256, 512, 768]) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x - 2, 0, 4, H); c.fillStyle = '#a09868'; for (let y = 4; y < H; y += 13) { c.fillRect(x - 9, y, 3, 7); c.fillRect(x + 6, y, 3, 7); } }   // seams and stitches
  c.fillStyle = '#2b2e1e'; c.fillRect(0, H * 0.84, W, H * 0.1); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, H * 0.84, W, 3); c.fillStyle = 'rgba(0,0,0,.5)'; for (let x = 0; x < W; x += 64) c.fillRect(x, H * 0.84, 3, H * 0.1);   // the elastic band
  for (const x of [W * 0.0 + 128, W * 0.5 + 128]) { c.save(); c.translate(x, H * 0.6); c.strokeStyle = c.fillStyle = '#d6d2b4'; c.lineWidth = 3; c.beginPath(); c.arc(0, -12, 24, Math.PI, 0); c.quadraticCurveTo(12, -20, 0, -12); c.quadraticCurveTo(-12, -20, -24, -12); c.stroke(); for (const q of [-24, 0, 24]) { c.beginPath(); c.moveTo(q, -12); c.lineTo(0, 24); c.stroke(); } c.beginPath(); for (const q of [-1, 1]) { c.moveTo(q * 10, 16); c.lineTo(q * 46, 0); c.lineTo(q * 30, 14); c.closePath(); } c.fill(); c.restore(); }   // the parachute and wings of the airborne troops
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(205,190,150,.28)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,16,8,.4)'); c.fillStyle = g; c.fillRect(0, 0, W, H);   // dust on top, grime below
});
VDV_TEX.encoding = THREE.sRGBEncoding; VDV_TEX.anisotropy = 4;
const VDV_COVER = surf(new THREE.MeshStandardMaterial({ map: VDV_TEX, roughness: 0.95 }), 'cloth', 0.35), VDV_LENS = new THREE.MeshStandardMaterial({ color: 0x020202, roughness: 0.18, metalness: 0 });
function vdvHead(o) {
  const { head, met, lea } = o, blk = smat(0x101011, 0.55), buff = smat(0x6b6a4c, 0.95), dome = new THREE.SphereGeometry(0.1535, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53); part(head, dome, VDV_COVER, 0, 0.02, 0).scale.set(0.95, 0.98, 1.08);
  const ring = (r, t, m, y, sx, sz, rx = 0) => { const g = new THREE.TorusGeometry(r, t, 7, 28); g.rotateX(Math.PI / 2); g.scale(sx, 1, sz); return part(head, g, m, 0, y, 0, rx); };
  ring(0.1525, 0.0052, blk, 0.007, 0.95, 1.08); ring(0.1525, 0.0085, blk, 0.052, 0.94, 1.065, -0.06);   // the rim, the strap of the goggles round the helmet
  part(head, BOX(0.05, 0.012, 0.03), blk, 0, 0.105, 0.128, 0.9); for (const s of [-1, 1]) { part(head, BOX(0.012, 0.03, 0.03), blk, s * 0.143, 0.045, -0.045, 0, s * 0.2); gnRope(head, [[s * 0.128, 0.0, -0.03], [s * 0.106, -0.07, -0.045], [s * 0.05, -0.133, -0.055], [0, -0.14, -0.058]], 0.0048, lea); gnRope(head, [[s * 0.128, 0.0, 0.05], [s * 0.106, -0.07, -0.045]], 0.0042, lea); part(head, BOX(0.008, 0.016, 0.014), met, s * 0.108, -0.066, -0.047); }   // the chin strap with its buckles
  const gl = grp(head, 0, -0.021, -0.004);   // the goggles: a curved frame, a black lens, vents and a foam edge
  const arc = (r, h, a, m, y, z, open = true) => { const g = new THREE.CylinderGeometry(r, r, h, 24, 1, open, Math.PI - a / 2, a); return part(gl, g, m, 0, y, z); };
  arc(0.112, 0.06, 2.5, buff, 0.004, -0.006); arc(0.118, 0.054, 2.3, blk, 0.004, -0.008); arc(0.1205, 0.039, 2.05, VDV_LENS, 0.004, -0.0085);
  for (const y of [0.0285, -0.0205]) { const g = new THREE.TorusGeometry(0.119, 0.0042, 7, 26, 2.3); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2 + 1.15); part(gl, g, blk, 0, y, -0.008); }
  for (const s of [-1, 1]) { part(gl, BOX(0.008, 0.05, 0.012), blk, s * 0.108, 0.004, -0.057, 0, s * 0.42); part(gl, BOX(0.01, 0.026, 0.05), blk, s * 0.119, 0.018, -0.03, 0.35, s * 0.1); for (let i = 0; i < 3; i++) part(gl, BOX(0.008, 0.003, 0.004), met, s * (0.022 + i * 0.016), 0.034, -0.122 + i * 0.006); }
  { const g = new THREE.SphereGeometry(0.018, 10, 8); g.scale(1, 1.1, 0.7); part(gl, g, buff, 0, -0.03, -0.108); }
  // the gaiter: a knitted tube in folds from the nose down into the collar
  const T = [[0.103, -0.03], [0.1055, -0.042], [0.1045, -0.055], [0.1015, -0.074], [0.096, -0.09], [0.0935, -0.104], [0.0945, -0.118], [0.09, -0.132], [0.094, -0.146], [0.088, -0.158]].reverse(), g = new THREE.LatheGeometry(T.map(([r, y]) => new THREE.Vector2(r, y)), 26), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), -P.getZ(i)), q = 1 + 0.018 * Math.sin(a * 5 + P.getY(i) * 90) + 0.012 * Math.sin(a * 11 - P.getY(i) * 60); P.setX(i, P.getX(i) * q * 0.94); P.setZ(i, P.getZ(i) * q * 1.04); } g.computeVertexNormals(); part(head, g, buff, 0, 0, -0.006);
  for (const [y, r, q] of [[-0.032, 0.103, 0.1], [-0.087, 0.0975, -0.16], [-0.118, 0.094, 0.12], [-0.143, 0.092, -0.08]]) { const t = new THREE.TorusGeometry(r, 0.0052, 7, 26); t.rotateX(Math.PI / 2); t.scale(0.94, 1, 1.04); part(head, t, buff, 0, y, -0.006, q); }
  // the respirator over it: a rubber half-mask with two filter boxes and a valve, straps round the neck and the back of the head
  const rub = smat(0x2f332e, 0.72), can = smat(0x59604a, 0.6), cup = new THREE.SphereGeometry(1, 20, 14); { const A = cup.attributes.position; for (let i = 0; i < A.count; i++) { const y = A.getY(i); A.setX(i, A.getX(i) * (y > 0 ? 1 - 0.5 * y : 1 - 0.15 * y * y)); } cup.scale(0.062, 0.058, 0.05); cup.computeVertexNormals(); } part(head, cup, rub, 0, -0.082, -0.098);
  { const t = new THREE.TorusGeometry(0.056, 0.0055, 7, 24); t.scale(1, 0.98, 1); part(head, t, rub, 0, -0.084, -0.1, -0.06); }
  for (const s of [-1, 1]) {
    const c = grp(head, s * 0.05, -0.096, -0.128); c.rotation.set(0.12, -s * 0.62, 0); const cy = (r, l, m, z) => { const q = CYL(r, r, l, 18); q.rotateX(Math.PI / 2); part(c, q, m, 0, 0, z); }; cy(0.022, 0.024, rub, 0.012); cy(0.031, 0.026, can, -0.01); cy(0.0325, 0.004, blk, -0.022); cy(0.0325, 0.004, blk, 0.002); cy(0.024, 0.003, met, -0.0245);
    gnRope(head, [[s * 0.054, -0.07, -0.108], [s * 0.098, -0.06, -0.05], [s * 0.1, -0.055, 0.03], [s * 0.05, -0.05, 0.103], [0, -0.05, 0.113]], 0.005, blk); gnRope(head, [[s * 0.05, -0.105, -0.106], [s * 0.093, -0.112, -0.045], [s * 0.094, -0.118, 0.03], [s * 0.045, -0.122, 0.092], [0, -0.123, 0.1]], 0.005, blk);
  }
  { const q = CYL(0.015, 0.017, 0.014, 16); q.rotateX(Math.PI / 2); part(head, q, blk, 0, -0.112, -0.143, 0.35); const w = CYL(0.0115, 0.0115, 0.004, 14); w.rotateX(Math.PI / 2); part(head, w, met, 0, -0.1145, -0.151, 0.35); }
}
{ const f = manMore; manMore = function (o) { f(o); if (o.look.hat === 'vdv') vdvHead(o); }; }

// ---- the same surfaces on everything else ----
surf(M.tarp, 'cloth', 3, false, 5); surf(M.wood, 'wood', 1.5); surf(M.bakelite, 'paint'); surf(M.steel, 'metal', 1.5); surf(M.rubber, 'metal', 2.5);
const _gnCamo = camoMat; camoMat = id => surf(_gnCamo(id), 'cloth');
surf(MANM, 'cloth', 1, true);
// round things rounder
const _gnTZ = tubeZ, _gnTX = tubeX, gnSeg = (r, s) => r > 0.3 ? Math.max(s, 26) : r > 0.1 ? Math.max(s, 20) : r > 0.03 ? Math.max(s, 12) : s;
tubeZ = (p, r, l, m, x, y, z, s = 12, r2 = r) => _gnTZ(p, r, l, m, x, y, z, gnSeg(Math.max(r, r2), s), r2); tubeX = (p, r, l, m, x, y, z, s = 14) => _gnTX(p, r, l, m, x, y, z, gnSeg(r, s));

'use strict';
// ======================= THE LIVING LAND =======================
// Trees of leafy twigs instead of green balls, firs with drooping branches, meadow flowers, and real snow: a layer with a
// thickness around the camera that boots and tracks press down and that keeps the trail. Farther off the ground is painted.
const NAT = { sn: { value: 0 }, snH: { value: 1e5 }, tm: GRASS.time, mats: {}, geo: {}, ctr: { value: new THREE.Vector3(1e9, 1e9, 0) }, none: { value: new THREE.Vector3() }, near: [], nk: '', flow: null, sh: null, depth: 0.24 };
const natR = s => { let q = s * 7919 % 2147483647 || 1; return () => (q = q * 16807 % 2147483647) / 2147483647; };

// ---- twigs: leaves, needles and bare branches painted once; the empty part keeps a leaf colour so that far twigs do not darken ----
function natTwig(kind) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = natR(kind.length * 31 + 5);
  const line = (a, b, d, e, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + d) / 2 + (r() - 0.5) * 18, (b + e) / 2 + (r() - 0.5) * 18, d, e); x.stroke(); };
  x.lineCap = 'round'; let bg = [66, 86, 36];
  if (kind === 'needle') {   // one branch from the trunk (left) to its tip (right), side shoots both ways
    bg = [52, 74, 38]; line(0, 256, 500, 256, 9, '#4a3a28');
    for (let k = 0; k < 90; k++) for (const w of [-1, 1]) { const g = 0.7 + r() * 0.6, q = 20 + k * 5.3; line(q, 256, q + 12, 256 + w * (12 + r() * 9), 2.4, `rgb(${48 * g | 0},${74 * g | 0},${36 * g | 0})`); }
    for (let i = 0; i < 20; i++) {
      const a = 12 + i / 20 * 455, s = i % 2 ? 1 : -1, L = (1 - i / 27) * (125 + r() * 85) * (0.5 + 0.5 * Math.min(1, i / 4)), dx = L * (0.45 + r() * 0.2), dy = s * L; line(a, 256, a + dx, 256 + dy, 3, '#4c3c28');
      for (let k = 0; k < 20; k++) { const t = k / 20, px = a + dx * t, py = 256 + dy * t, g = 0.7 + r() * 0.6; for (const w of [-1, 1]) { const an = Math.atan2(dy, dx) + w * (0.55 + r() * 0.5), l = 11 + r() * 9; line(px, py, px + Math.cos(an) * l, py + Math.sin(an) * l, 2.4, `rgb(${48 * g | 0},${74 * g | 0},${36 * g | 0})`); } }
    }
  } else {
    const tips = []; const grow = (a, b, an, L, w) => { const d = a + Math.cos(an) * L, e = b + Math.sin(an) * L; line(a, b, d, e, w, kind === 'bare' ? '#6d6156' : '#57452f'); tips.push([a + (d - a) * 0.5, b + (e - b) * 0.5], [d, e]); if (L > (kind === 'bare' ? 30 : 34)) for (let i = 0; i < 3; i++) grow(a + (d - a) * (0.5 + i * 0.25), b + (e - b) * (0.5 + i * 0.25), an + (i - 1) * 0.75 + (r() - 0.5) * 0.5, L * (0.62 + r() * 0.12), Math.max(1.6, w * 0.62)); };
    if (kind === 'bare') { bg = [120, 112, 104]; for (let i = 0; i < 5; i++) grow(256, 470, -Math.PI / 2 + (i - 2) * 0.46, 150 + r() * 30, 6); }
    else {
      for (let i = 0; i < 6; i++) grow(256, 256, i * 1.05 + r() * 0.5, 70 + r() * 62, 5);
      for (let i = 0; i < 14; i++) tips.push([256 + (r() - 0.5) * 130, 256 + (r() - 0.5) * 130]);
      const leaf = (a, b, s, an, k) => { x.save(); x.translate(a, b); x.rotate(an); const g = x.createLinearGradient(-s, 0, s, 0); g.addColorStop(0, `rgb(${58 * k | 0},${80 * k | 0},${30 * k | 0})`); g.addColorStop(1, `rgb(${104 * k | 0},${124 * k | 0},${52 * k | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(-s, 0); x.bezierCurveTo(-s * 0.3, -s * 0.72, s * 0.6, -s * 0.5, s, 0); x.bezierCurveTo(s * 0.6, s * 0.5, -s * 0.3, s * 0.72, -s, 0); x.fill(); x.strokeStyle = `rgba(190,205,110,${0.25 + r() * 0.2})`; x.lineWidth = 1; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s * 0.9, 0); x.stroke(); x.restore(); };
      for (let L = 0; L < 3; L++) for (const [a, b] of tips) { if (r() < 0.38) continue; const px = a + (r() - 0.5) * 34, py = b + (r() - 0.5) * 34; if (Math.hypot(px - 256, py - 256) < 238) leaf(px, py, 10 + r() * 8, r() * 6.3, (0.42 + L * 0.27) * (0.75 + r() * 0.5)); }
    }
  }
  const D = x.getImageData(0, 0, N, N).data, o = new Uint8Array(D.length); for (let i = 0; i < D.length; i += 4) { const k = D[i + 3] / 255; for (let q = 0; q < 3; q++) o[i + q] = k > 0.04 ? D[i + q] : bg[q]; o[i + 3] = D[i + 3]; }
  const t = new THREE.DataTexture(o, N, N, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, MAXANISO); t.needsUpdate = true; return t;
}
const NAT_ALPHA = 'vec2 nx = dFdx(vUv) * 512.0, ny = dFdy(vUv) * 512.0; diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(max(dot(nx, nx), dot(ny, ny)), 1e-6))) * 0.13;\n';   // small twigs far away stay as thick as near
const NAT_DULL = '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.12; material.specularRoughness = 1.0;';
// a far tree is a simple shape, left out within natR of the point the full ones were last put round
const NAT_FAR = 'uniform vec3 natC;\n', NAT_CUT = '\n#ifdef USE_INSTANCING\n if (natC.z > 0.0 && distance(instanceMatrix[3].xz, natC.xy) < natC.z) transformed = vec3(0.0);\n#endif\n';
const natFol = (kind, far = false, key = '', pic = null) => {
  const id = kind + (far ? '~' : '') + key; if (NAT.mats[id]) return NAT.mats[id];
  const m = NAT.mats[id] = new THREE.MeshStandardMaterial({ map: pic ? pic : far ? natFol(kind).map : natTwig(kind.replace('2', '')), color: kind === 'leaf2' ? 0xffd9a0 : 0xffffff, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.86 }); m.userData.lin = true; m.userData.fol = m.userData.tree = true;
  m.onBeforeCompile = sh => {
    sh.uniforms.gTime = NAT.tm; sh.uniforms.natSn = NAT.sn; sh.uniforms.natH = NAT.snH; sh.uniforms.natC = far ? NAT.ctr : NAT.none;
    sh.vertexShader = NAT_FAR + 'uniform float gTime; varying float vNY; varying float vHY;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        { vec3 q0 = instanceMatrix[3].xyz; float k = position.y * 0.012; transformed.x += (sin(gTime * 1.3 + q0.x * 0.3 + position.y * 0.6) * 0.6 + sin(gTime * 3.7 + position.x * 2.1 + q0.z) * 0.25) * k; transformed.z += sin(gTime * 1.1 + q0.z * 0.3 + position.x) * 0.5 * k; }
        vNY = normalize(mat3(instanceMatrix) * normal).y; vHY = (instanceMatrix * vec4(position, 1.0)).y;
      #else
        vNY = normal.y; vHY = position.y;
      #endif` + NAT_CUT);
    sh.fragmentShader = 'uniform float natSn, natH; varying float vNY; varying float vHY;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + (pic ? NAT_ALPHA.replace('* 0.13', '* 0.42') : NAT_ALPHA))
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float s = natSn * smoothstep(natH - 25.0, natH + 25.0, vHY) * ${kind === 'bare' ? '0.45' : 'smoothstep(-0.35, 0.6, vNY * 0.8 - 0.22 + (diffuseColor.g - 0.05) * 3.0 + 0.25 * sin(vUv.x * 19.0 + sin(vUv.y * 13.0) * 2.0))'}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.445, 0.52) * (0.62 + 3.4 * min(diffuseColor.g, 0.13)), clamp(s, 0.0, 0.8)); }`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;')
      .replace('#include <lights_physical_fragment>', NAT_DULL).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * pow(clamp(dot(-geometry.viewDir, directionalLights[0].direction), 0.0, 1.0), 4.0) * 0.45;\n#endif\nreflectedLight.directDiffuse *= 0.72; reflectedLight.indirectDiffuse *= 1.4; reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0;');   // light goes through the leaves: softer in the sun, clearer in the shade
  };
  { const k = 'fol' + (kind === 'bare') + (pic ? 'i' : ''); m.customProgramCacheKey = () => k; }
  return m;
};
const natBark = (far = false) => {
  const id = far ? 'bark~' : 'bark'; if (NAT.mats[id]) return NAT.mats[id]; const m = NAT.mats[id] = new THREE.MeshStandardMaterial({ map: tex('bark', 1), roughness: 1 }); m.userData.tree = true;
  m.onBeforeCompile = sh => { sh.uniforms.natC = far ? NAT.ctr : NAT.none; sh.vertexShader = NAT_FAR + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + NAT_CUT); }; m.customProgramCacheKey = () => 'bark'; return m;
};
// the shadow of a twig has the holes of a twig
const natDep = m => NAT.mats['d' + m.uuid] || (NAT.mats['d' + m.uuid] = knHook(Object.assign(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: 0.42 }), { side: THREE.DoubleSide }), [0, 0], 'dl'));

// ---- shapes ----
function natCards(list, C, up = 0.35) {   // [x, y, z, size, normal, spin, shade, w/h]: square twigs, lit as one round crown about C
  const pos = [], nor = [], uv = [], col = [], idx = [], n = V3(), u = V3(), v = V3(), p = V3(), q = V3();
  for (const [x, y, z, s, N, a, k, asp = 1] of list) {
    n.copy(N).normalize(); u.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(); v.crossVectors(n, u); const c = Math.cos(a), d = Math.sin(a), b = pos.length / 3;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const e = i * s * asp / 2, f = j * s / 2; p.set(x, y, z).addScaledVector(u, e * c - f * d).addScaledVector(v, e * d + f * c); pos.push(p.x, p.y, p.z);
      q.copy(p).sub(C).normalize().addScaledVector(n, 0.45); q.y += up; q.normalize(); nor.push(q.x, q.y, q.z); uv.push(i * 0.5 + 0.5, j * 0.5 + 0.5); col.push(k, k, k);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function natLimb(a, b, r0, r1, seg = 7) { const d = V3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 5)), uv.getY(i) * L / 1.6); g.translate(0, L / 2, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()))); g.translate(a.x, a.y, a.z); return g; }
// a broad tree: a trunk, limbs into several clumps, and twigs on the skin of every clump
function natBroad(seed, win) {
  const r = natR(seed), H = 11.5, C = V3(0, 7.2, 0), hi = [], lo = [], wood = [], B = [], fork = V3((r() - 0.5) * 0.5, 3.2, (r() - 0.5) * 0.5);
  wood.push(natLimb(V3(0, -0.4, 0), fork, 0.42, 0.29, 8), natLimb(fork, V3(fork.x * 1.4, 8.6, fork.z * 1.4), 0.29, 0.09, 8));
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + r() * 0.8, y = 4.7 + i / 8 * 5, k = Math.sin(Math.min(1, (y - 3) / 7.4) * Math.PI) * 2.75 + 0.35, b = V3(Math.cos(a) * k, y, Math.sin(a) * k), s = 1.75 + r() * 0.6; B.push([b, s]); if (i < 7) wood.push(natLimb(V3(fork.x, fork.y + i * 0.55 - 0.3, fork.z), b, 0.15, 0.04, 5)); }
  for (const [b, s] of B) {
    for (let i = 0; i < (win ? 5 : 15); i++) { const y = 1 - 2 * (i + 0.5) / (win ? 5 : 15), a = i * 2.4 + r() * 1.2, h = Math.sqrt(1 - y * y), n = V3(Math.cos(a) * h, y, Math.sin(a) * h), p = V3().copy(b).addScaledVector(n, s * (0.5 + r() * 0.62)), out = clamp(p.distanceTo(C) / 4.6, 0, 1), k = clamp(0.45 + 0.45 * out + 0.04 * (p.y - 6), 0.42, 1.12); hi.push([p.x, p.y, p.z, (win ? 2.6 : 1.75) + r() * 0.9, win ? V3(r() - 0.5, 0.2, r() - 0.5) : V3(n.x + (r() - 0.5) * 2, n.y + (r() - 0.5) * 1.6 + 0.2, n.z + (r() - 0.5) * 2), win ? 0 : r() * 6.3, win ? 0.8 : k * (0.8 + r() * 0.4)]); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), n = V3(Math.cos(a), (i - 1) * 0.6, Math.sin(a)); lo.push([b.x + n.x * s * 0.35, b.y + n.y * s * 0.45, b.z + n.z * s * 0.35, s * 2.1, n, win ? 0 : r() * 6.3, clamp(0.62 + 0.05 * (b.y - 6), 0.45, 1)]); }
  }
  return { wood: THREE.BufferGeometryUtils.mergeBufferGeometries(wood), wlo: natLimb(V3(0, -0.4, 0), V3(fork.x * 1.4, 7.5, fork.z * 1.4), 0.4, 0.12, 4), hi: natCards(hi, C), lo: natCards(lo, C) };
}
function natPoplar(seed, win) {   // a column of upright twigs
  const r = natR(seed), H = 13, C = V3(0, 6, 0), hi = [], lo = [], wood = [natLimb(V3(0, -0.4, 0), V3(0, 11.5, 0), 0.24, 0.05, 7)], R = y => 1.15 * Math.pow(Math.sin(clamp((y - 0.7) / (H - 0.7), 0.02, 0.99) * Math.PI), 0.62);
  for (let i = 0; i < 58; i++) { const y = 1.4 + i / 58 * (H - 2), a = i * 2.4, k = R(y) * (0.55 + r() * 0.4), n = V3(Math.cos(a), 0.25 + r() * 0.4, Math.sin(a)); hi.push([Math.cos(a) * k, y, Math.sin(a) * k, 1.35 + r() * 0.5, n, win ? 0 : r() * 6.3, 0.55 + 0.45 * r() * (k / 1.2) + y * 0.02]); }
  for (let i = 0; i < 12; i++) { const y = 1.8 + i / 12 * (H - 2.6), a = i * 1.1; lo.push([0, y, 0, R(y) * 2 + 0.9, V3(Math.cos(a), 0, Math.sin(a)), win ? 0 : r() * 6.3, 0.75]); }
  const f = l => { const g = natCards(l, C, 0.2); return g; }; return { wlo: natLimb(V3(0, -0.4, 0), V3(0, 9, 0), 0.24, 0.08, 3), wood: THREE.BufferGeometryUtils.mergeBufferGeometries(wood), hi: f(hi), lo: f(lo) };
}
function natFir(seed) {   // whorls of branches that droop, shorter to the top
  const r = natR(seed), H = 10.4, make = (T, n) => {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    for (let t = 0; t < T; t++) { const k = t / (T - 1), y = 1.3 + Math.pow(k, 0.68) * (H - 1.9), L = (2.8 * (1 - k) + 0.6) * (0.88 + r() * 0.24), m = Math.max(3, Math.round(n * (1 - k * 0.3)));
      for (let i = 0; i < m; i++) {
        const a = (i + (t % 2) * 0.5) / m * 6.283 + r() * 0.35, ca = Math.cos(a), sa = Math.sin(a), w = L * (T > 6 ? 0.42 : 0.6) + 0.12, dr = -(0.3 + r() * 0.16) * L * (1 - k * 0.5), b = pos.length / 3;
        for (const [u, v] of [[0, -1], [0, 1], [0.55, -1], [0.55, 1], [1, -1], [1, 1]]) { const o = u * L, h = y + dr * u * (0.55 + 0.45 * u) - Math.abs(v) * w * 0.62; pos.push(ca * o - sa * v * w, h, sa * o + ca * v * w); const q = V3(ca * 0.75, 0.75, sa * 0.75).normalize(); nor.push(q.x, q.y, q.z); uv.push(u, v * 0.5 + 0.5); const s = 0.38 + 0.68 * u + k * 0.12; col.push(s, s, s); }
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3, b + 3, b + 4, b + 5);
      } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  };
  return { wood: natLimb(V3(0, -0.4, 0), V3(0, H - 0.9, 0), 0.22, 0.02, 7), wlo: natLimb(V3(0, -0.4, 0), V3(0, 6, 0), 0.22, 0.08, 3), hi: make(15, 7), lo: make(7, 5) };
}
function natBush(seed) { const r = natR(seed), l = []; for (let i = 0; i < 11; i++) { const y = 0.08 + r() * 0.55, a = i * 2.4, k = 0.42 * Math.sqrt(1 - y * y * 0.8); l.push([Math.cos(a) * k, y, Math.sin(a) * k, 0.72 + r() * 0.25, V3(Math.cos(a) + r() - 0.5, 0.4 + r() * 0.5, Math.sin(a) + r() - 0.5), r() * 6.3, 0.55 + y * 0.7]); } return natCards(l, V3(0, -0.1, 0), 0.4); }
const natGeo = (k, f) => { const g = NAT.geo[k] || (NAT.geo[k] = f()), c = {}; for (const i in g) c[i] = g[i].clone(); c.key = k; return c; };   // the old map frees its shapes, so each map gets copies
const natFr = v => ((v % 1) + 1) % 1;
// One kind of tree all over the map. Far off it stands in tiles of 400 m as a simple shape; the full trees round the camera
// are one batch, filled again as you move: few draw calls however many trees there are.
const NR = 50;
// A far tree is a photograph of the full one, taken once: from two sides on two crossed cards, and from above on a lying one for the pilots.
// A handful of big twigs looked like torn rags against the sky.
function natImp(G, kind, bark) {
  const I = NAT.imp || (NAT.imp = {}), id = G.key + kind; let q = I[id];
  if (!q) {
    G.hi.computeBoundingBox(); G.wood.computeBoundingBox(); const b = G.hi.boundingBox.clone().union(G.wood.boundingBox), R = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.03, y0 = -0.4, y1 = b.max.y * 1.02, W = 1024, H = 512, src = natFol(kind).map;
    const sc = new THREE.Scene(), leaf = new THREE.MeshBasicMaterial({ map: src, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, fog: false, toneMapped: false }), wood = new THREE.MeshBasicMaterial({ map: tex('bark', 1), vertexColors: !!G.wood.attributes.color, fog: false, toneMapped: false });
    sc.add(new THREE.Mesh(G.hi, leaf), new THREE.Mesh(G.wood, wood)); const rt = new THREE.WebGLRenderTarget(W * 2, H * 2, { depthBuffer: true }); rt.texture.encoding = THREE.sRGBEncoding;
    const o = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(), au = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.clear();
    const shot = (x, w, cam) => { rt.viewport.set(x * 2, 0, w * 2, H * 2); renderer.setRenderTarget(rt); cam.updateMatrixWorld(); renderer.render(sc, cam); };
    const side = a => { const c = new THREE.OrthographicCamera(-R, R, y1, y0, 0.1, R * 6); c.position.set(Math.sin(a) * R * 3, 0, Math.cos(a) * R * 3); c.rotation.y = a; return c; };
    shot(0, 256, side(0)); shot(256, 256, side(Math.PI / 2)); { const c = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, y1 * 2); c.position.set(0, y1 + 1, 0); c.rotation.x = -Math.PI / 2; shot(512, 512, c); }
    const big = new Uint8Array(W * H * 16), D = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, big); renderer.setRenderTarget(o); renderer.setClearColor(cc, ca); renderer.autoClear = au; renderer.shadowMap.autoUpdate = sh; rt.dispose(); leaf.dispose(); wood.dispose();
    // four pixels into one; what is empty takes the mean colour of the tree, or the far ones would get dark edges
    let m = [0, 0, 0], n = 0; for (let i = 0; i < big.length; i += 4) if (big[i + 3] > 127) { for (let k = 0; k < 3; k++) m[k] += big[i + k]; n++; } m = m.map(v => v / Math.max(1, n));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = (y * W + x) * 4; let a = 0, c = [0, 0, 0]; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const s = ((y * 2 + j) * W * 2 + x * 2 + i) * 4; if (big[s + 3] > 127) { a++; for (let k = 0; k < 3; k++) c[k] += big[s + k]; } } for (let k = 0; k < 3; k++) D[e + k] = a ? c[k] / a : m[k]; D[e + 3] = a ? 160 + a * 23 : 0; }   // a thin twig counts as a whole one
    const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, MAXANISO); t.needsUpdate = true;
    q = I[id] = { t, R, y0, y1, n };
  }
  const { R, y0, y1 } = q, pos = [], nor = [], uv = [], col = [], idx = [], h = y1 * 0.45, quad = (P, N, u0, u1) => { const b = pos.length / 3; P.forEach((p, i) => { pos.push(...p); const v = V3(...N[i]).normalize(); nor.push(v.x, v.y, v.z); uv.push(i === 0 || i === 3 ? u0 : u1, i > 1 ? 1 : 0); col.push(1, 1, 1); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  quad([[-R, y0, 0], [R, y0, 0], [R, y1, 0], [-R, y1, 0]], [[-0.7, 0.5, 0], [0.7, 0.5, 0], [0.5, 0.9, 0], [-0.5, 0.9, 0]], 0.002, 0.248);
  quad([[0, y0, R], [0, y0, -R], [0, y1, -R], [0, y1, R]], [[0, 0.5, 0.7], [0, 0.5, -0.7], [0, 0.9, -0.5], [0, 0.9, 0.5]], 0.252, 0.498);
  quad([[-R, h, R], [R, h, R], [R, h, -R], [-R, h, -R]], [[-0.3, 1, 0.3], [0.3, 1, 0.3], [0.3, 1, -0.3], [-0.3, 1, -0.3]], 0.502, 0.998);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return { g, m: natFol(kind, true, id, q.t) };
}
function natPlant(G, list, kind, f, sh, o = {}) {   // o: its own bark, how many full trees at most
  if (MAP.sea) list = list.filter(t => heightAt(t[0], t[1]) > MAP.sea.y + 1.2); if (!list.length) return;
  const TS = MAP.big ? list.length > 40000 ? 2000 : 1000 : list.length > 3000 ? 700 : 400, d = new THREE.Object3D(), M = new Float32Array(list.length * 16), cells = new Map(), tiles = new Map(), add = (m, k, i) => { const a = m.get(k); if (a) a.push(i); else m.set(k, [i]); };
  list.forEach((t, i) => { d.rotation.set(0, 0, 0); d.position.set(t[0], heightAt(t[0], t[1]) + f(t, d), t[1]); d.updateMatrix(); d.matrix.toArray(M, i * 16); add(cells, Math.floor(t[0] / NR) * 10007 + Math.floor(t[1] / NR), i); add(tiles, Math.floor(t[0] / TS) * 1000 + Math.floor(t[1] / TS), i); });
  const W = { M, cells, ms: null, n: 0, far: [], ti: new Uint16Array(list.length), tk: new Uint16Array(list.length) }; if (sh) woodAdd(M, list.length, WOOD_SH[sh], W);   // js/trees.js
  const put = (geo, mat, ids, s) => { const g = new THREE.BufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); g.boundingSphere = s; const m = new THREE.InstancedMesh(g, mat, ids.length); ids.forEach((i, k) => m.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), k * 16)); m.castShadow = false; m.receiveShadow = false; WORLD.group.add(m); VEGM.push({ hi: m, lo: null, s, drop: false }); return m; };
  const imp = kind !== 'bare' && G.key ? natImp(G, kind) : null; if (imp) imp.m.color.copy(natFol(kind).color);
  const bx = new THREE.Box3(), c = V3();
  for (const ids of tiles.values()) { bx.makeEmpty(); for (const i of ids) bx.expandByPoint(c.set(M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14])); const s = new THREE.Sphere(bx.getCenter(V3()), bx.getSize(V3()).length() / 2 + 22); ids.forEach((i, k) => { W.ti[i] = W.far.length; W.tk[i] = k; }); W.far.push(imp ? [put(imp.g, imp.m, ids, s)] : [put(G.lo, natFol(kind, true), ids, s), put(G.wlo, (o.bark || natBark)(true), ids, s)]); }
  const n = Math.min(list.length, o.n || 1400), ms = [[G.hi, natFol(kind)], [G.wood, (o.bark || natBark)()]].map(([g, m]) => { if (!m.userData.kn) knHook(m, [0, 0], 'v'); const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (m.userData.fol) o.customDepthMaterial = natDep(m); WORLD.group.add(o); return o; });
  ms[1].instanceMatrix = ms[0].instanceMatrix; W.ms = ms; W.n = n; NAT.near.push(W);
}
const natR0 = () => ({ high: 120, low: 45 }[CFG.gfx] ?? 75);
function natNear(p) {
  if (!NAT.near.length) return; const R = natR0(), C = NAT.ctr.value; if (NAT.rw === R && Math.hypot(p.x - C.x, p.z - C.y) < 12) return;
  let r = R; const get = r => NAT.near.every(L => { let k = 0; const A = L.ms[0].instanceMatrix.array, x0 = Math.floor((p.x - r) / NR), x1 = Math.floor((p.x + r) / NR), z0 = Math.floor((p.z - r) / NR), z1 = Math.floor((p.z + r) / NR);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const q of L.cells.get(i * 10007 + j) || []) { const o = q * 16; if (Math.hypot(L.M[o + 12] - p.x, L.M[o + 14] - p.z) >= r) continue; if (k >= L.n) return false; for (let e = 0; e < 16; e++) A[k * 16 + e] = L.M[o + e]; k++; }
    for (const m of L.ms) m.count = k; L.ms[0].instanceMatrix.needsUpdate = true; return true; });
  while (!get(r) && r > 15) r *= 0.75; C.set(p.x, p.z, r); NAT.rw = R;
}
// everything that grows, called by buildMap
function natTrees(def, pops, fruit, oaks) {
  const win = def.look === 'winter', kind = win ? 'bare' : 'leaf', leaf = natFol(kind), T = { desert: [1.12, 0.98, 0.8], snow: [1.05, 0.95, 0.8], mountain: [1.08, 0.98, 0.78] }[def.look ? '' : def.biome] || [1, 1, 1]; leaf.color.setRGB(...(win ? [1, 1, 1] : T.map((v, i) => v * [1.32, 1.04, 0.95][i]))); natFol(kind, true).color.copy(leaf.color);
  const put = (G, list, sc, sh = 'broad') => { if (!list.length) return; const f = (t, d) => { const s = sc(t); d.rotation.set(0, natFr(t[0] * 3.7 + t[1] * 1.3) * 6.283, 0); d.scale.set(s, s * (0.92 + natFr(t[1] * 2.9) * 0.18), s); return 0; }; natPlant(G, list, kind, f, sh); };
  const two = (list, sc, k) => { for (let i = 0; i < 2; i++) put(natGeo('b' + i + win, () => natBroad(11 + i * 17, win)), list.filter(t => (natFr(t[0] * 7.7 + t[1] * 5.1) < 0.5) === !i), sc); };
  put(natGeo('p' + win, () => natPoplar(5, win)), pops, t => 0.78 + natFr(t[0] * 13.7) * 0.4, 'poplar');
  two(fruit, t => (def.look === 'forest' ? 0.62 : 0.46) + natFr(t[1] * 7.3) * (def.look === 'forest' ? 0.5 : 0.14)); two(oaks, t => 0.95 + natFr(t[1] * 7.3) * 0.4);
}
function natPines(def, pines) { const f = (t, d) => { const s = 0.7 + natFr(t[0] * 3.1) * 0.8; d.rotation.set(0, natFr(t[1] * 1.7) * 6.283, 0); d.scale.set(s, s, s); return -0.1; }; const G = natGeo('f', () => natFir(3)); natPlant(G, pines, 'needle', f, 'fir'); }
// big old trees: rows along the edges of the fields and lone ones between
function natOaks(def, ZS, LEN, free) {
  const n = { valley: 46, forest: 20, trench: 14, oasis: 8 }[def.look] ?? { green: 46, mountain: 10 }[def.biome] ?? 0, out = [];
  for (let k = 0; k < n * LEN; k++) {
    const z = (srand() - 0.5) * (def.big ? ZS : 3300), x = riverX(z) + (srand() - 0.5) * MAP.width(z) * 1.7, a = (srand() < 0.7 ? 0 : 1.57) + (srand() - 0.5) * 0.3, m = srand() < 0.3 ? 1 : 5 + Math.floor(srand() * 9), st = 9 + srand() * 4;
    for (let i = 0; i < m; i++) { const px = x + Math.sin(a) * i * st + (srand() - 0.5) * 2.4, pz = z + Math.cos(a) * i * st + (srand() - 0.5) * 2.4, h = heightAt(px, pz); if (Math.abs(px - roadX(pz)) < 10 || h > (def.big ? 150 : 75) || normalAt(px, pz, _v1).y < 0.86 || waterAt(px, pz) > h - 0.4 || Object.values(PLACES).some(P => Math.hypot(px - P.x, pz - P.z) < P.r * 0.9) || aeroAt(px, pz, 40) || !free([px, pz])) continue; out.push([px, pz, 2]); }
  }
  return out;
}

// ---- flowers of the meadow ----
function natFlowers() {
  if (NAT.flow) { if (NAT.flow.m.parent) NAT.flow.m.parent.remove(NAT.flow.m); NAT.flow.m.geometry.dispose(); NAT.flow.m.material.dispose(); NAT.flow = null; }
  const k = { valley: 1, forest: 0.7, trench: 0.6 }[MAP.look] || (MAP.biome === 'green' ? 0.9 : MAP.biome === 'mountain' ? 0.35 : 0); if (!k || !GR.near) return;
  const pos = [], nor = [], col = [], r = natR(9), tri = (a, b, c, C) => { for (const q of [a, b, c]) { pos.push(...q); nor.push(0, 1, 0); col.push(...C); } };
  for (let i = 0; i < 6; i++) { const a = i * 2.4, R = 0.15 + r() * 0.38, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 0.6 + r() * 0.4, s = 0.022 + r() * 0.014, g = [0.12, 0.2, 0.04]; tri([x - 0.004, 0, z], [x + 0.004, 0, z], [x, h, z], g); for (let p = 0; p < 6; p++) { const b = p * 1.047, d = b + 1.047; tri([x, h, z], [x + Math.cos(b) * s, h + 0.012, z + Math.sin(b) * s], [x + Math.cos(d) * s, h + 0.012, z + Math.sin(d) * s], [1, 1, 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const n = 1500, m = new THREE.InstancedMesh(g, grMat(), n); m.instanceColor = new THREE.BufferAttribute(new Float32Array(n * 3), 3); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; WORLD.group.add(m); NAT.flow = { m, n, k: k * Math.min(1, grDens()), cx: 1e9, cz: 1e9, R: 34, cell: 1.5 };
}
function natFlow(p) {
  const F = NAT.flow; if (!F || Math.hypot(p.x - F.cx, p.z - F.cz) < 4) return; F.cx = p.x; F.cz = p.z; const d = new THREE.Object3D(), C = F.m.instanceColor.array; let k = 0;
  for (let ix = Math.floor((p.x - F.R) / F.cell); ix * F.cell < p.x + F.R; ix++) for (let iz = Math.floor((p.z - F.R) / F.cell); iz * F.cell < p.z + F.R; iz++) {
    const a = ghash(ix * 5 + 17, iz), b = ghash(iz * 7 + 3, ix), c = ghash(ix + 501, iz * 3), x = (ix + a) * F.cell, z = (iz + b) * F.cell, L = Math.hypot(x - p.x, z - p.z); if (L > F.R || k >= F.n || c > F.k * smooth(0.35, 0.8, noise2(x * 0.03 + 9, z * 0.03) * 0.5 + 0.5)) continue;
    const q = grCell(GR.near, Math.floor(x / GR.near.cell), Math.floor(z / GR.near.cell)); if (!q) continue; const s = 0.55 * (0.8 + a * 0.5) * smooth(F.R, F.R * 0.7, L); if (s < 0.05) continue;
    d.position.set(q.x, q.y, q.z); d.rotation.set(0, b * 6.3, 0); d.scale.set(1, s, 1); d.updateMatrix(); F.m.setMatrixAt(k, d.matrix); const w = noise2(x * 0.02 + 40, z * 0.02) > 0.25 ? [0.85, 0.85, 0.78] : c < 0.06 ? [0.45, 0.25, 0.7] : [0.9, 0.62, 0.05]; C[k * 3] = w[0]; C[k * 3 + 1] = w[1]; C[k * 3 + 2] = w[2]; k++;
  }
  F.m.count = k; F.m.instanceMatrix.needsUpdate = F.m.instanceColor.needsUpdate = true;
}
const _natGrass = initGrass; initGrass = function () { _natGrass(); if (MAP) { natFlowers(); natSnowInit(); } };

// ---- the snow ----
// the ground's own weights of snow at the corners of the height grid, asked in between
const NS = { N: 0, c: 0.25, w: new Map(), k: null };
function natW(x, z) {
  const c = WORLD.cell, h = WORLD.size / 2, u = (x + h) / c, v = (z + h) / c, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
  const at = (a, b) => { const k = b * HN + a; let w = NS.w.get(k); if (w === undefined) { const X = -h + a * c, Z = -h + b * c; groundAttr(X, Z, groundH(X, Z), MAP, NS.sp, NS.ti, 0); w = NS.ti[3]; NS.w.set(k, w); } return w; };
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}
NS.sp = new Float32Array(3); NS.ti = new Float32Array(4);
function natDepth(x, z, y) {   // 0..1 of the full depth; -1 where there is a hole or a house
  if (heightAt(x, z) < y - 0.005) return -1;
  for (const b of bldNear(x, z)) if (b.kind !== 'rock' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 < y + 0.6) return -1;
  let w = smooth(0.35, 0.75, natW(x, z)); if (w <= 0) return 0;
  w *= smooth(3.7, 5.2, Math.abs(x - roadX(z))); const A = MAP.airfield; if (w <= 0 || aeroAt(x, z, 1.5) || (A && Math.abs(x - A.x - 50) < 32 && Math.abs(z - A.z) < A.len / 2) || waterAt(x, z) > y - 0.12) return 0;
  return w;
}
function natSnowInit() {
  if (NAT.sh) { if (NAT.sh.parent) NAT.sh.parent.remove(NAT.sh); NAT.sh.geometry.dispose(); NAT.sh.material.dispose(); NAT.sh = null; }
  const win = MAP.look === 'winter', any = win || MAP.biome === 'snow' || MAP.look === 'valley'; NAT.sn.value = any ? 1 : 0; NAT.snH.value = win ? -1e4 : MAP.look === 'valley' ? 310 : 200; NS.w.clear(); NS.k = null;
  if (!any || CFG.gfx === 'low') return;
  const N = NS.N = CFG.gfx === 'high' ? 208 : 144, g = new THREE.BufferGeometry(), idx = new Uint32Array((N - 1) * (N - 1) * 6); let q = 0;
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx[q++] = a; idx[q++] = a + N; idx[q++] = a + 1; idx[q++] = a + N; idx[q++] = a + N + 1; idx[q++] = a + 1; }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); for (const [k, n] of [['position', 3], ['normal', 3], ['sD', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * N * n), n).setUsage(THREE.DynamicDrawUsage));
  NS.H = new Float32Array(N * N); NS.D = new Float32Array(N * N); NS.G = new Float32Array(N * N * 2); NS.id = new Float64Array(N * N).fill(1e15);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }); m.userData.lin = true; NS.cam = { value: new THREE.Vector2() };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { gTr: { value: GR.tex }, nSnow: { value: tex('snow_n', 1, false) }, sCam: NS.cam });
    const F = `uniform sampler2D gTr; uniform vec2 sCam; varying vec2 vSW; varying float vSD;
      float sDr(vec2 p) { return 0.5 + 0.22 * sin(p.x * 0.83 + sin(p.y * 0.61) * 1.4) + 0.18 * sin(p.y * 1.27 + p.x * 0.4 + sin(p.x * 0.9)) + 0.1 * sin(p.x * 3.1 + p.y * 1.7 + sin(p.y * 2.3)); }
      float sPr(vec2 p) { return texture2D(gTr, p / ${GR.S.toFixed(1)}).b; }
      float sTop(vec2 p, float d) { float e = d * (1.0 - smoothstep(${(N * NS.c * 0.36).toFixed(1)}, ${(N * NS.c * 0.475).toFixed(1)}, length(p - sCam))), k = sPr(p), r = 4.0 * k * (1.0 - k); return ${NAT.depth} * e * ((0.72 + 0.56 * sDr(p)) * (1.0 - 0.86 * smoothstep(0.1, 0.9, k)) + r * 0.16); }\n`;
    sh.vertexShader = 'attribute float sD;\n' + F + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSW = position.xz; vSD = sD; { float d = sTop(vSW, max(sD, 0.0)); transformed.y += d - 0.06 * (1.0 - smoothstep(0.0, 0.05, d)); }');
    sh.fragmentShader = 'uniform sampler2D nSnow;\n' + F + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vSD < -0.02) discard;')
      .replace('#include <map_fragment>', `float sP = sPr(vSW); diffuseColor.rgb = vec3(0.40, 0.445, 0.52) * (0.92 + 0.16 * sDr(vSW * 0.21)) * mix(vec3(1.0), vec3(0.72, 0.79, 0.9), smoothstep(0.15, 0.9, sP));`)
      .replace('#include <normal_fragment_begin>', `float faceDirection = 1.0; vec3 geometryNormal = normalize(vNormal);
        float sd0 = max(vSD, 0.0), sx = sTop(vSW + vec2(0.12, 0.0), sd0) - sTop(vSW - vec2(0.12, 0.0), sd0), sz = sTop(vSW + vec2(0.0, 0.12), sd0) - sTop(vSW - vec2(0.0, 0.12), sd0);
        vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix); vec2 tn = (texture2D(nSnow, vSW * 0.45).xy + texture2D(nSnow, vSW * 0.13 + 0.37).xy) - 1.0;
        wn = normalize(wn + vec3(-sx / 0.24 + tn.x * 0.4, 0.0, -sz / 0.24 - tn.y * 0.4)); vec3 normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`)
      .replace('#include <emissivemap_fragment>', NAT_GLINT('vSW', '1.0')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vec3(0.94, 1.03, 1.14);');   // light wanders inside the snow and comes out blue in the shade
  };
  m.customProgramCacheKey = () => 'snow' + N;
  const s = NAT.sh = new THREE.Mesh(g, m); s.frustumCulled = false; s.receiveShadow = true; s.castShadow = false; WORLD.group.add(s);
}
// grains of snow that flash as you move, close by and only in the light
function NAT_GLINT(p, k) { return `#include <emissivemap_fragment>
  { float gd = length(vViewPosition), gk = (${k}) * (1.0 - smoothstep(5.0, 16.0, gd)); if (gk > 0.01) { vec2 gc = floor(${p} * 70.0); float a = fract(sin(dot(mod(gc, 512.0), vec2(12.9898, 78.233))) * 43758.5453), b = fract(a * 91.7 + dot(normalize(vViewPosition), vec3(7.0, 11.0, 5.0)) * 2.0); totalEmissiveRadiance += vec3(0.55, 0.6, 0.7) * step(0.985, a) * step(0.86, b) * gk * NAT_L; } }`.replace('NAT_L', '0.8 * min(1.0, directionalLights[0].color.r * 0.5)'); }
// a new or a filled-in dugout: only the snow round it is laid again, and one far away changes nothing (the bots dig all the time)
function natPits(p, N, c) {
  const L = PIT.list; if (NS.pl === L && NS.pn === L.length) return; NS.pl = L; NS.pn = L.length;
  const was = NS.ps || new Set(), now = NS.ps = new Set(L), ch = L.filter(q => !was.has(q)); for (const q of was) if (!now.has(q)) ch.push(q);
  for (const q of ch) {
    const r = Math.hypot(q.hl, q.hw) + 6; if (Math.max(Math.abs(q.cx - p.x), Math.abs(q.cz - p.z)) > N * c / 2 + r + 4) continue; NS.k = null;
    for (let b = Math.floor((q.cz - r) / c); b <= (q.cz + r) / c; b++) for (let a = Math.floor((q.cx - r) / c); a <= (q.cx + r) / c; a++) NS.id[(((b % N) + N) % N) * N + ((a % N) + N) % N] = 1e15;
  }
}
function natSnow(p) {
  const s = NAT.sh; if (!s) return; const gy = groundH(p.x, p.z); s.visible = p.y - gy < 70 && p.y > gy - 1; if (!s.visible) return;
  NS.cam.value.set(p.x, p.z); const N = NS.N, c = NS.c, i0 = Math.round(p.x / c / 8) * 8 - N / 2, j0 = Math.round(p.z / c / 8) * 8 - N / 2, key = i0 + '|' + j0; natPits(p, N, c); if (key === NS.k) return;
  NS.k = key;
  const { H, D, G, id } = NS, P = s.geometry.attributes.position.array, Q = s.geometry.attributes.normal.array, S = s.geometry.attributes.sD.array; let v = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, v++) {
    const a = i0 + i, b = j0 + j, t = (((b % N) + N) % N) * N + ((a % N) + N) % N, k = a * 1e6 + b, x = a * c, z = b * c;
    if (id[t] !== k) { id[t] = k; const y = H[t] = groundH(x, z); D[t] = natDepth(x, z, y); normalAt(x, z, _v1); G[t * 2] = _v1.x; G[t * 2 + 1] = _v1.z; }
    const y = H[t], nx = G[t * 2], nz = G[t * 2 + 1]; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; Q[v * 3] = nx; Q[v * 3 + 1] = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)); Q[v * 3 + 2] = nz; S[v] = D[t];
  }
  for (const k of ['position', 'normal', 'sD']) s.geometry.attributes[k].needsUpdate = true;
}
// a trail in the snow stays: it fills up in minutes, not seconds
const _natPress = grPress; grPress = function (x, z, r, mx, mz, k, life) { _natPress(x, z, r, mx, mz, k, NAT.sh ? life * 30 : life); };
const _natUpd = updateGrass; updateGrass = function (dt, p) {
  _natUpd(dt, p); if (!p || !MAP) return; tnDeep(false, () => { natNear(p); natFlow(p); natSnow(p); });
  if (NAT.sh && NAT.sh.visible) {
    if (!GR.near && (NAT.t = (NAT.t || 0) + dt) > 0.05) { grTread(NAT.t, p); NAT.t = 0; }
    if ((NAT.tt = (NAT.tt || 0) - dt) < 0 && TRAPS.length) { NAT.tt = 2; for (const t of TRAPS) if (Math.abs(t.pos.x - p.x) < 28 && Math.abs(t.pos.z - p.z) < 28) grPress(t.pos.x, t.pos.z, 0.5, 0, 0, 0.75, 9); }   // a mine under the snow shows as a dent
  }
};

// ---- snow lying on roofs, walls, logs and stones ----
for (const m of [MAT.adobe, MAT.adobeDark, MAT.wood, MAT.canvas, MAT.sand, MAT.earth, MAT.concrete, MAT.metal, MAT.stone, MAT.crate, DIG_MAT.heap]) natCap(m);
function natCap(m) {
  if (!m || m.userData.cap) return; m.userData.cap = true; const old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (sh, r) => {
    if (old) old.call(m, sh, r); sh.uniforms.natSn = NAT.sn; sh.uniforms.natH = NAT.snH;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCapW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 cw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cw = instanceMatrix * cw;
      #endif
      vCapW = (modelMatrix * cw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float natSn, natH; varying vec3 vCapW; float capS;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        capS = 0.0; if (natSn > 0.5) { vec3 cn = inverseTransformDirection(normal, viewMatrix); float nz = sin(vCapW.x * 2.3 + sin(vCapW.z * 1.7) * 2.0) * sin(vCapW.z * 2.9 + vCapW.y) * 0.13; capS = smoothstep(0.42, 0.62, cn.y + nz) * smoothstep(natH - 25.0, natH + 25.0, vCapW.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.445, 0.52), capS); normal = normalize(mix(normal, geometryNormal, capS * 0.8)); }`);
  };
  m.customProgramCacheKey = () => 'cap' + key; m.needsUpdate = true;
}
const _natMap = buildMap; buildMap = function (...a) {
  if (!MAP || MAP.id !== a[0]) { NAT.near = []; WOOD.m.clear(); NAT.ctr.value.set(1e9, 1e9, 0); } const r = _natMap(...a); if (MAT.rock) natCap(MAT.rock);
  for (const V of VEGM) for (const o of [V.hi, V.lo]) if (o && o.material.userData.fol && o.castShadow) o.customDepthMaterial = natDep(o.material); return r;
};

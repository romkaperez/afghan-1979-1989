'use strict';
// ======================= THE RIVERS =======================
// The river bed is cut into the height grid after everything else has shaped it, so the water always lies in a channel:
// the bed is under the surface, both banks stand above it, and the edges of the water mesh are buried in the banks.
// The surface keeps nearly level along the valley. The shader colours it by depth, lets it flow and foam at the shore.
const WATER_STEP = 4, RIV = { shore: 14, edge: 33, z0: 0 };
const SWIM_DEPTH = 1.15;   // deep enough to swim: the water comes up over the chest
const riverSec = z => { const s = (riverX(z + 4) - riverX(z - 4)) / 8; return Math.sqrt(1 + s * s); };
const riverD = (x, z) => Math.abs(x - riverX(z)) / riverSec(z);   // metres from the middle of the river, across it
function waterLevel(z) {
  const f = (z + RIV.z0) / WATER_STEP, i = Math.floor(f);
  if (!AT.wl || i < 0 || i >= AT.wl.length - 1) return -Infinity;
  return AT.wl[i] + (AT.wl[i + 1] - AT.wl[i]) * (f - i);
}
// the height of the water surface at a point, or -Infinity where there is no water (a dry trench in the bank included)
function waterAt(x, z) {
  if (!AT.wl || Math.abs(x - riverX(z)) > 90 || riverD(x, z) > RIV.edge) return -Infinity;
  const l = waterLevel(z); return groundH(x, z) > l + 0.3 ? -Infinity : l;
}
const swimDepthAt = (x, z) => waterAt(x, z) - heightAt(x, z);

// called by buildMap() when the height grid is ready and nothing stands on it yet
function riverCarve(def) {
  AT.wl = null; if (def.dry && !def.water) return;
  const c = WORLD.cell, B = RIV.shore, bank = (RIV.edge = B + 1.45 * c + 1) + 1.45 * c, Z = RIV.z0 = Math.min(def.ends + 90, WORLD.play + 60);
  const n = Math.floor(2 * Z / WATER_STEP) + 1; let a = new Float32Array(n);
  for (let i = 0; i < n; i++) {   // the lowest ground beside the river, both banks
    const z = clamp(-Z + i * WATER_STEP, -def.ends, def.ends), x = riverX(z), s = riverSec(z); let m = 1e9;
    for (const d of [24, 32, 40, 50]) m = Math.min(m, heightAt(x + d * s, z), heightAt(x - d * s, z));
    a[i] = m - 0.6;
  }
  const lo = new Float32Array(n), R = 20, G = 30;
  for (let i = 0; i < n; i++) { let m = 1e9; for (let k = Math.max(0, i - R); k <= Math.min(n - 1, i + R); k++) m = Math.min(m, a[k]); lo[i] = m; }
  for (let p = 0; p < 2; p++) { const q = p ? a.slice() : lo; for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -G; k <= G; k++) { const j = clamp(i + k, 0, n - 1), g = G + 1 - Math.abs(k); s += q[j] * g; w += g; } a[i] = s / w; } }
  AT.wl = a;
  for (let j = 0; j < HN; j++) {
    const z = -WORLD.size / 2 + j * c, L = waterLevel(z); if (L === -Infinity) continue;
    const cx = riverX(z), s = riverSec(z), i0 = Math.max(0, Math.floor((cx - 90 * s + WORLD.size / 2) / c)), i1 = Math.min(HN - 1, Math.ceil((cx + 90 * s + WORLD.size / 2) / c));
    for (let i = i0; i <= i1; i++) {
      const d = Math.abs(-WORLD.size / 2 + i * c - cx) / s, k = j * HN + i; let h = HG[k];
      // an even slope from the bed up through the waterline: on so coarse a grid only that gives a smooth shore
      const even = L + (d - B) * 0.2;
      h = lerp(even, lerp(Math.min(h, L + 0.5 + (d - B) * 0.35), h, smooth(60, 90, d)), smooth(B + 3, bank, d));
      if (d > B && d < bank) h = Math.max(h, L + Math.min(0.5, (d - B) * 0.2));
      HG[k] = h;
    }
  }
}

function waterNormals() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S), W = [];
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const f = 1 + Math.floor(i / 2.2), an = rn() * 6.283; W.push([Math.round(Math.cos(an) * f), Math.round(Math.sin(an) * f), 0.9 / (1 + f) ** 1.15, rn() * 6.283]); }
  const T = Math.PI * 2 / S;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let dx = 0, dy = 0; for (const [a, b, k, ph] of W) { const q = Math.cos((a * i + b * j) * T + ph) * k; dx += q * a; dy += q * b; }
    dx *= 0.35; dy *= 0.35; const l = Math.hypot(dx, dy, 1), k = (j * S + i) * 4;
    img.data[k] = (-dx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANISO; return t;
}
const WATER_U = { wt: { value: 0 }, wn: { value: null }, wLod: { value: 0 }, wDeep: { value: new THREE.Color() }, wShal: { value: new THREE.Color() } };
function waterMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.3 });
  m.userData.lin = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WATER_U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDep, aC; attribute vec2 aFl; uniform float wLod; varying float vDep; varying vec2 vFl;')
      // far off the ground is drawn too coarsely to hold the channel: there the ribbon narrows and lifts over it
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDep = aDep; vFl = aFl; float wk = wLod * smoothstep(1000.0, 2300.0, distance(cameraPosition, position));
        transformed.x = mix(transformed.x, aC + (transformed.x - aC) * 0.55, wk); transformed.y += wk * 2.2; vDep = mix(vDep, 2.0, wk);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float wt; uniform sampler2D wn; uniform vec3 wDeep, wShal; varying float vDep; varying vec2 vFl; float wFoam;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wd = length(vViewPosition), dp = max(vDep, 0.0);
        vec2 n1 = texture2D(wn, vFl / 7.0 + vec2(0.006, -0.08) * wt).xy - 0.5, n2 = texture2D(wn, vFl.yx / 2.3 + vec2(-0.27, 0.03) * wt).yx - 0.5, n3 = texture2D(wn, vFl / 37.0 + vec2(-0.003, -0.012) * wt).xy - 0.5;
        vec2 wv = (n1 * 0.5 + n2 * 0.55 / (1.0 + wd * 0.03) + n3 * 0.22) * 0.24 / (1.0 + wd * 0.006);
        float wz = 0.5 + n1.x + n2.y;
        wFoam = (1.0 - smoothstep(0.02, 0.4, dp + wz * 0.25 - 0.1)) * smoothstep(0.35, 0.75, wz) * 0.55;
        vec3 wc = mix(wShal, wDeep, 1.0 - exp(-dp * 1.3));
        diffuseColor.rgb = mix(wc, vec3(0.62, 0.64, 0.6), wFoam);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness + min(wd * 0.00012, 0.16), 0.8, wFoam);')
      .replace('#include <normal_fragment_maps>', `normal = normalize((viewMatrix * vec4(wv.x, 1.0, wv.y, 0.0)).xyz);
        float wf = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
        diffuseColor.a = max(clamp(1.0 - exp(-dp * 1.5), 0.0, 0.94), wFoam) ; diffuseColor.a = mix(diffuseColor.a, 1.0, wf * smoothstep(0.0, 0.25, dp));`);
  };
  return m;
}
function buildWater(def) {
  AT.water = null; if (!AT.wl) return;   // the old mesh went with the old map
  const U = WATER_U; U.wn.value = U.wn.value || waterNormals(); U.wLod.value = def.big ? 1 : 0;
  const muddy = def.look === 'oasis' || def.biome === 'desert', cold = def.look === 'winter' || def.biome === 'snow';
  U.wDeep.value.setHex(muddy ? 0x35331f : cold ? 0x1a2c30 : 0x1c2c22).convertSRGBToLinear(); U.wShal.value.setHex(muddy ? 0x8a7a52 : cold ? 0x5a6e6c : 0x66704c).convertSRGBToLinear();
  const g0 = AT.water = new THREE.Group(), mat = AT.wmat = AT.wmat || waterMat(), NC = 14, DZ = 5, SEG = 80, rows = Math.floor(2 * RIV.z0 / DZ) - 1; let run = 0;
  for (let r0 = 0; r0 < rows; r0 += SEG) {
    const pos = [], nor = [], dep = [], ac = [], fl = [], idx = [], m = Math.min(SEG, rows - r0);
    for (let r = 0; r <= m; r++) {
      const z = -RIV.z0 + (r0 + r) * DZ, cx = riverX(z), s = riverSec(z), L = waterLevel(z); if (r) run += DZ * s;
      for (let i = 0; i <= NC; i++) {
        const o = (i / NC * 2 - 1) * RIV.edge, x = cx + o * s; pos.push(x, L, z); nor.push(0, 1, 0); dep.push(L - groundH(x, z)); ac.push(cx); fl.push(o, run);
        if (r && i) { const b = r * (NC + 1) + i, a = b - NC - 1; idx.push(a - 1, b - 1, a, a, b - 1, b); }
      }
    }
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('aDep', F(dep, 1)); g.setAttribute('aC', F(ac, 1)); g.setAttribute('aFl', F(fl, 2)); g.setIndex(idx);
    const w = new THREE.Mesh(g, mat); w.receiveShadow = true; g0.add(w);
  }
  WORLD.group.add(g0);
}

// ---- bullets and bombs that fall into it throw up water, not dust ----
function waterSpray(p, k) {
  const n = Math.round(7 * k);
  for (let i = 0; i < n; i++) { const a = rand(0, 6.28), r = rand(0, 0.7) * k; SMOKE.add(p.x, p.y + 0.05, p.z, Math.cos(a) * r, rand(2, 4.5) * Math.sqrt(k), Math.sin(a) * r, rand(0.5, 1) * Math.sqrt(k), 0.12 * k, 0.6 * k, 0xe6eef0, 0xc8d4d6, 0.75, 0, 0.6, 9); }
}
const _wImpact = impactFx;
impactFx = function (p, kind, n) {
  if (kind === 'ground') { const w = waterAt(p.x, p.z); if (w > p.y + 0.05) { waterSpray(_v3.set(p.x, w, p.z), 1); return; } }
  _wImpact(p, kind, n);
};
const _wExpl = explosionFx;
explosionFx = function (p, size, air = false) {
  _wExpl(p, size, air); const w = air ? -Infinity : waterAt(p.x, p.z);
  if (w > p.y - 1.5) for (let i = 1; i < 4; i++) waterSpray(_v3.set(p.x + rand(-1, 1), w, p.z + rand(-1, 1)), Math.min(8, 1.5 * i * Math.sqrt(size)));
};

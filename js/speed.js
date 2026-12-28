'use strict';
// ======================= SPEED =======================
// the big map has some fifteen thousand tiles of plants, nearly all of them hidden: they live in a group of their own that shows
// three.js only the visible ones and is never recomputed, for the plants do not move
renderer.debug.checkShaderErrors = false;   // reading the logs of a shader stops the game until the driver is done
const SPD = { g: null, all: [], fps: 60, n: 0, t: 0 };
function spdSift() { if (SPD.g) SPD.g.children = SPD.all.filter(o => o.visible); }
const _spdMap = buildMap; buildMap = function (...a) {
  const was = WORLD.group, r = _spdMap(...a), W = WORLD.group, set = new Set(); if (W === was) return r;   // the same map again: it is kept as it is
  SPD.g = null; SPD.all = []; for (const v of VEGM) for (const o of [v.hi, v.lo]) if (o && o.parent === W) set.add(o);
  if (!set.size) return r;
  const g = SPD.g = new THREE.Group(); W.updateMatrixWorld(true); W.children = W.children.filter(o => !set.has(o)); SPD.all = [...set];
  for (const o of SPD.all) { o.parent = g; o.layers.enable(3); }   // 3: seen in the mirror of the water
  g.updateMatrixWorld = () => {}; g.traverse = f => { f(g); for (const o of SPD.all) f(o); };   // whoever walks the scene (colours, freeing the memory) meets the hidden ones too
  W.add(g); spdSift(); return r;
};
const _spdAtmo = updateAtmo; updateAtmo = function (dt) { const t = AT.vegT; _spdAtmo(dt); if (!(AT.vegT <= t)) spdSift(); };
// every shader of the battle is made behind the loading screen, not when the first soldier or tank comes near
function spdWarm() {
  const seen = new Set(), L = []; scene.traverse(o => { if (!o.material) return; const c = o.geometry && o.geometry.attributes && o.geometry.attributes.color;
    for (const m of [].concat(o.material)) { const k = m.uuid + (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : '') + (o.isSkinnedMesh ? 's' : '') + (c ? c.itemSize : ''); if (!seen.has(k)) { seen.add(k); L.push(o); } } });
  const rt = renderer.getRenderTarget(), gl = renderer.getContext(), mats = new Set(); for (const o of L) for (const m of [].concat(o.material)) mats.add(m);
  scene.updateMatrixWorld(); if (POST.on) renderer.setRenderTarget(POST.rt); scene.traverse = f => { for (const o of L) f(o); };
  try {
    // first only hand all the shaders to the driver, which builds them side by side, and wait for them together; the second pass finds them ready
    const link = gl.linkProgram, par = gl.getProgramParameter, P = []; gl.linkProgram = p => { link.call(gl, p); P.push(p); }; gl.getProgramParameter = (p, k) => k === gl.ACTIVE_UNIFORMS ? 0 : par.call(gl, p, k);
    try { renderer.compile(scene, camera); } finally { delete gl.linkProgram; delete gl.getProgramParameter; }
    for (const p of P) gl.getProgramParameter(p, gl.LINK_STATUS);
    if (P.length) { for (const m of mats) m.dispose(); renderer.compile(scene, camera); }
  } catch (e) { console.error(e); } finally { delete scene.traverse; renderer.setRenderTarget(rt); }
}
const _spdStart = startMission; startMission = function (...a) { const r = _spdStart(...a); lightsUpdate(0); spdWarm(); return r; };
// how fast the game really runs: gfx.js and effects.js spare a slow computer the shadows and the mirror of every other frame
const _spdFrame = renderFrame; renderFrame = function (dt) {
  const n = performance.now(); if (SPD.t) SPD.fps += (1000 / Math.max(1, n - SPD.t) - SPD.fps) * 0.03; SPD.t = n; _spdFrame(dt);
};

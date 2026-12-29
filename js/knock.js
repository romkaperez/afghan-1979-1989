'use strict';
// ======================= WHAT THE BLAST WAVE DOES =======================
// The front of a big explosion (shock.js) runs over the field at its real speed, and where it passes trees and grass bend
// away and swing back (close to a very big blast they stay down), vehicles rock or are thrown on their side or roof, men are
// flung off their feet and get up again. Under the roof of a dugout nobody is touched.
const KN = { L: [], N: 8, U: { value: [] }, on: { value: 0 }, dep: {}, men: new Set(), veh: new Set(), fall: 0, dead: [], pow: 0, air: 0 };
for (let i = 0; i < KN.N; i++) KN.U.value.push(new THREE.Vector4(0, 0, 0, -1));
// under the logs of a dugout: in its room, below the roof
const knSafe = p => PIT.roofs.some(R => p.x > R.x0 - 0.2 && p.x < R.x1 + 0.2 && p.z > R.z0 - 0.2 && p.z < R.z1 + 0.2 && p.y < R.y0 + 0.1);

// ---- trees, bushes and grass: bent in the vertex shader about their foot ----
const KN_GLSL = `
  uniform vec4 knW[${KN.N}]; uniform float knOn; uniform vec2 knF;
  vec3 knBend(vec3 q, mat4 im) {
    if (knOn < 0.5) return q;
    vec3 c0 = im[0].xyz, c1 = im[1].xyz, c2 = im[2].xyz, foot = im[3].xyz - vec3(0.0, knF.x * length(c0) + knF.y, 0.0); vec2 lean = vec2(0.0);
    for (int i = 0; i < ${KN.N}; i++) {
      vec4 w = knW[i]; if (w.w < 0.0) continue; vec2 a = foot.xz - w.xy; float d = length(a) + 0.01, s = (w.w - d) / 343.0; if (s <= 0.0) continue;
      float z = max(0.8, d / w.z), P = 84.0 / z + 270.0 / (z * z) + 700.0 / (z * z * z); if (P < 2.0) continue;
      float A = 1.2 * (1.0 - exp(-P / 38.0)), down = w.z > 9.0 ? smoothstep(45.0, 85.0, P) : 0.0;
      lean += a / d * A * min(1.0, s / 0.16) * mix(exp(-s * 0.6) * cos(s * (2.6 + fract(foot.x * 0.37) * 0.9)), 1.0, down);
    }
    float th = min(length(lean), knF.x > 0.0 ? 1.0 : 1.12); if (th < 0.004) return q;
    vec3 u = vec3(normalize(lean), 0.0).xzy, v = (im * vec4(q, 1.0)).xyz - foot; float h = v.y, f = dot(v, u);
    vec3 r = v + u * (f * (cos(th) - 1.0) + h * sin(th)); r.y = h * cos(th) - f * sin(th) * 0.6; r.y = max(r.y, min(h, 0.05));
    vec3 g = r + foot - im[3].xyz; return vec3(dot(c0, g) / dot(c0, c0), dot(c1, g) / dot(c1, c1), dot(c2, g) / dot(c2, c2));
  }
`;
function knHook(mat, f, key) {
  const old = mat.onBeforeCompile; mat.userData.kn = true;
  mat.onBeforeCompile = (sh, r) => {
    if (old) old.call(mat, sh, r); sh.uniforms.knW = KN.U; sh.uniforms.knOn = KN.on; sh.uniforms.knF = { value: new THREE.Vector2(f[0], f[1]) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KN_GLSL).replace('#include <project_vertex>', '#ifdef USE_INSTANCING\n transformed = knBend(transformed, instanceMatrix);\n#endif\n#include <project_vertex>');
  };
  const pk = mat.userData.tree ? mat.customProgramCacheKey.call(mat) : ''; mat.customProgramCacheKey = () => 'kn' + key + pk; mat.needsUpdate = true; return mat;
}
const knFoot = m => m === MAT.poplar ? [6, 0] : m === MAT.leaf ? [2.6, 0] : m === MAT.palmL ? [0, 9] : [0, 0];   // the crown hangs above its foot
const _knMap = buildMap;
buildMap = function (...a) {
  const r = _knMap(...a);
  for (const V of VEGM) for (const o of [V.hi, V.lo]) {
    if (!o || !o.isInstancedMesh || o.material === MAT.rock || o.material.name === 'rock') continue; const f = knFoot(o.material);
    if (!o.material.userData.kn) knHook(o.material, f, 'v');
    if (o.castShadow) o.customDepthMaterial = KN.dep[f] || (KN.dep[f] = knHook(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), f, 'd'));
  }
  return r;
};

// ---- the front ----
const _knWave = blastWave;
blastWave = function (p, size) {
  const W = BW.W || bwTNT(size); _knWave(p, size); if (W <= 25) { for (const R of PIT.roofs) knRoof(R, bwP(W, knRoofD(R, p))); return; }
  if (KN.L.length >= KN.N) { let i = KN.L.findIndex(w => !w.hold); if (i < 0) i = 0; KN.L.splice(i, 1); }
  const k = Math.cbrt(W); KN.L.push({ p: V3().copy(p), W, k, r: k * 0.8, hold: k > 9, seen: new Set() });
};
// a nuclear front does not push, it sweeps men away: twice as hard as anything else and farther than a kilometre
const knF = (w, P) => w.W >= 1e6 ? clamp(P / 55 * 1.9, 0.45, 2.6) : Math.min(1, P / 55);
const KN_THR = { truck: 32, ifv: 65, tank: 110, static: 50 };   // kPa that turn it over in a long push; a short blow needs far more
function knVeh(u, w, P) {
  const dx = u.pos.x - w.p.x, dz = u.pos.z - w.p.z, d = Math.hypot(dx, dz) || 1, dir = V3(dx / d, 0, dz / d), thr = (KN_THR[u.cls] || 45) * (1 + 12 / w.k);
  if (!isAir(u) && P > thr) {
    if (u.alive && !u.mirror && !u.remote) damage(u, 1e5, 'blast', null, 'body', dir);
    if (!u.flip) { u.flip = { dir, t: -1, wait: 0, f: Math.min(1, P / thr / 3), big: w.W >= 1e6 ? 1.7 : 1 }; KN.veh.add(u); } return;
  }
  if (P > 5) { u.rock = { dir, t: 0, a: Math.min(0.42, P / thr * 0.4 + 0.03), base: null, last: null }; KN.veh.add(u); }
}
function knMan(u, w, P) {
  const nk = w.W >= 1e6; if (P < (nk ? 7 : 9) || u.inVeh || u.chute || u.swim || knSafe(u.pos)) return;
  const dx = u.pos.x - w.p.x, dz = u.pos.z - w.p.z, d = Math.hypot(dx, dz) || 1, f = knF(w, P) * (nk && u.prone ? 0.6 : 1);
  const v = nk ? 16 : 13; u.kb = { x: dx / d * v * f, z: dz / d * v * f, vy: Math.min(11, 2 + 4 * f), y: 0, t: 0, yaw: Math.atan2(dx, dz), T: 1.3 + Math.min(1.6, f) * 1.4, f, n: f > 1.2 ? f > 1.9 ? 2 : 1 : 0 }; u.kb.A = u.kb.vy / 4.9; KN.men.add(u);
}
function knStep(dt) {
  for (let i = KN.L.length - 1; i >= 0; i--) {
    const w = KN.L[i];
    for (let left = dt, n = 0; left > 0 && n < 24; n++) { const v = bwV(w.W, w.r), h = Math.min(left, Math.max(0.002, w.r * 0.15 / v)); w.r += v * (n === 23 ? left : h); left -= h; }
    const Pr = bwP(w.W, w.r);
    if (!w.shut) { for (const R of PIT.roofs) if (!w.seen.has(R)) { const d = knRoofD(R, w.p); if (d <= w.r) { w.seen.add(R); knRoof(R, bwP(w.W, d)); } } if (Pr < 0.6) w.shut = true; }
    if (!w.over) {
      const src = V3(w.p.x, w.p.y + 3 + w.k * 0.7, w.p.z);
      for (const u of UNITS) {
        if (u.isPlayer || w.seen.has(u) || !u.root.visible) continue; const d = u.pos.distanceTo(w.p); if (d > w.r) continue; w.seen.add(u);
        if (u.kind === 'man' && !u.alive) { if (w.W >= 1e6 && !u.mirror && !u.remote) knDead(u, w, bwP(w.W, d)); continue; } let P = bwP(w.W, d); if (P < 5) continue; if (!losClear(src, unitCenter(u, V3()))) P *= w.W >= 1e6 ? 0.7 : 0.5;   // a hill in between takes half of it
        if (u.kind === 'man') knMan(u, w, P); else knVeh(u, w, P);
      }
      if (Pr < 4) { w.over = true; }
    }
    if (!w.hold && Pr < 2 && (w.end = (w.end || 0) + dt) > 8) KN.L.splice(i, 1);
  }
  KN.on.value = KN.L.length ? 1 : 0;
  for (let i = 0; i < KN.N; i++) { const w = KN.L[i], v = KN.U.value[i]; if (w) v.set(w.p.x, w.p.z, w.k, w.r); else v.w = -1; }
  if (KN.fall > 0 && PL.body && PL.body.alive) { KN.fall -= dt; if (PL.onGround && !PL.veh && !PL.swim) { KN.fall = 0; PL.proneT = true; camera.rotation.z = 0; if (KN.pow > 0.6) knLand(PL.body, KN.pow); KN.pow = 0; } }   // landed flat; running or a jump gets him up
}
const _knBw = bwUpdate; bwUpdate = function (dt) { _knBw(dt); knStep(dt); knRoofs(dt); };

// ---- inside a dugout: sand runs down between the logs, the lamps flicker and swing ----
KN.roof = new Map();
const knRoofD = (R, p) => Math.hypot((R.x0 + R.x1) / 2 - p.x, R.y0 - p.y, (R.z0 + R.z1) / 2 - p.z);
function knRoof(R, P) {   // P: the pressure over the roof, kPa
  if (P < 0.8 || camera.position.distanceToSquared(V3(R.x0, R.y0, R.z0)) > 60 * 60) return; const a = clamp(0.15 + P / 25, 0, 1), o = KN.roof.get(R); if (o && o.a * Math.exp(-o.t / 1.8) > a) return;
  const jets = []; for (let i = 0; i < 4 + a * 8; i++) jets.push([rand(R.x0 + 0.35, R.x1 - 0.35), rand(R.z0 + 0.35, R.z1 - 0.35), rand(0, 0.5), rand(1.2, 2.2 + a * 4)]);   // where, when it starts, how long it runs
  KN.roof.set(R, { a, t: 0, jets });
}
function knRoofs(dt) {
  for (const [R, o] of KN.roof) {
    if (!PIT.roofs.includes(R) || (o.t += dt) > 7) { KN.roof.delete(R); continue; }
    const y = R.y0 - 0.02;
    for (const [x, z, t0, T] of o.jets) {
      const k = (o.t - t0) / T; if (k < 0 || k > 1) continue; const n = (1 - k * 0.8) * 420 * dt;   // a thin stream that runs dry
      for (let i = Math.random() < n % 1 ? -1 : 0; i < Math.floor(n); i++) { const s = Math.random() * dt, v = rand(0.7, 1.3); SMOKE.add(x + rand(-0.018, 0.018), y - v * s - 3.5 * s * s, z + rand(-0.025, 0.025), rand(-0.07, 0.07), -v - 7 * s, rand(-0.07, 0.07), rand(0.55, 0.66), 0.012, 0.03, 0xe6cf9c, 0xd2ba86, 0.9, 0.6, 0, 7); }
      if (Math.random() < dt * 6) SMOKE.add(x, y - 2.1, z, rand(-0.2, 0.2), 0.12, rand(-0.2, 0.2), rand(1, 2), 0.12, 0.6, 0xd8c498, 0xc8b48a, 0.4, 0, 0.8, 0);   // dust where it lands
    }
    if (o.t < 0.25) for (let i = 0; i < o.a * 9; i++) SMOKE.add(rand(R.x0 + 0.2, R.x1 - 0.2), y, rand(R.z0 + 0.2, R.z1 - 0.2), rand(-0.3, 0.3), rand(-0.9, -0.2), rand(-0.3, 0.3), rand(0.8, 1.8), 0.06, 0.55, 0xcdb78c, 0xc0aa80, 0.5, 0, 0.7, 0.2);
  }
}
const _knLamps = updateLamps;
updateLamps = function (dt) {
  _knLamps(dt); if (!KN.roof.size && !KN.dim) return; KN.dim = KN.roof.size > 0;
  for (const L of DIG.lamps) {
    let a = 0, t = 0; for (const [R, o] of KN.roof) if (L.p.x > R.x0 && L.p.x < R.x1 && L.p.z > R.z0 && L.p.z < R.z1 && L.p.y < R.top) { a = o.a * Math.exp(-o.t / 2.2); t = o.t; }
    const s = Math.floor(t * 14 + L.ph), n = Math.abs(Math.sin(s * 78.233 + L.ph) * 43758.5) % 1, out = a > 0.02 && n < a * 0.75, k = out ? 0.06 : 1 - a * 0.5 * n, fl = L.g.userData.flame; if (fl) fl.visible = !out;
    for (const l of DIG.pool) if (l.lamp === L) { l.intensity *= k; l.position.set(L.p.x + Math.sin(t * 7) * 0.22 * a, L.p.y, L.p.z + Math.cos(t * 5.6) * 0.18 * a); }
  }
};

// ---- the player ----
const _knHit = bwHit;
bwHit = function (w, d) {
  if (!w.big || !PL.body || !PL.body.alive) return _knHit(w, d);
  const B = PL.body;
  if (!PL.veh && !PL.ride && !PL.armor && knSafe(B.pos)) {   // in a dugout: a thud and a tremor (the sand and the lamps: knRoof)
    const P = bwP(w.W, d) * 0.12; bwShake(Math.min(0.9, 0.5 * P ** 0.38), 0.6); bwSound(w, d, P);
    return;
  }
  const on = PL.onGround, vx = B.vel.x, vz = B.vel.z, vy = PL.vy; _knHit(w, d);
  if (PL.veh || PL.ride || PL.armor || PL.swim || PL.chute || DOOM.b && DOOM.b.ball) return;
  const c = camera.position, P = bwP(w.W, d) * (losClear(c, V3(w.p.x, w.p.y + 3 + Math.cbrt(w.W) * 0.7, w.p.z)) ? 1 : w.W >= 1e6 ? 0.7 : 0.5); if (P <= (w.W >= 1e6 ? 7 : 9)) return;
  const nk = w.W >= 1e6, f = knF(w, P) * (PL.proneT && on ? nk ? 0.55 : 0.35 : 1), v = V3(c.x - w.p.x, 0, c.z - w.p.z).normalize();   // a man lying down is moved much less
  B.vel.set(vx + v.x * 17 * f, 0, vz + v.z * 17 * f); PL.vy = Math.max(vy, Math.min(10.5, 6 * f)); PL.onGround = false; KN.fall = nk ? 9 : 4; KN.pow = f; KN.air = 0; KN.vx = nk ? v.x * 16 * f : 0; KN.vz = nk ? v.z * 16 * f : 0; if (nk) PL.proneT = false;
};

// ---- men thrown off their feet: no orders until they are up again ----
const _knMan = updateMan;
updateMan = function (u, dt) {
  const K = u.kb; if (!K || !u.alive) return _knMan(u, dt);
  const h0 = heightAt(u.pos.x, u.pos.z); u.pos.x += K.x * dt; u.pos.z += K.z * dt; COL_IN = !!u.player; collideCircle(u.pos, 0.35, 1.7); COL_IN = false; inWorld(u.pos);
  const s = Math.max(0, 1 - dt * (K.y > 0.02 ? K.f > 1.2 ? 0.35 : 0.6 : 5)); K.x *= s; K.z *= s; u.pos.y = heightAt(u.pos.x, u.pos.z); if (Math.abs(u.pos.y - h0) > 2) K.x = K.z = 0;
  u.spd = 0; u.vel.set(0, 0, 0); u.yaw = K.yaw; u.root.position.copy(u.pos); u.root.rotation.y = u.yaw;
};
const _knQ = new THREE.Quaternion(), _knA = V3(), _knC = V3();
function knPose(dt) {
  for (const u of KN.men) {
    const K = u.kb, b = u.m && u.m.body; if (!K || !b || !u.alive || !UNITS.includes(u)) { if (K && b && K.f > 1.2 && !u.alive && !u.mirror && !u.remote) KN.dead.push({ u, x: K.x, z: K.z, vy: K.vy, y: K.y, s: 3 }); u.kb = null; KN.men.delete(u); continue; }
    K.t += dt; K.vy -= 9.8 * dt; const up = K.y > 0; K.y = Math.max(0, K.y + K.vy * dt); if (up && !K.y && K.f > 0.6 && !K.hit) { K.hit = true; if (!u.mirror && !u.remote) knLand(u, K.f); } if (K.y > 0) K.T = Math.max(K.T, K.t + 0.8);
    const k = smooth(0, 0.3, K.t) * (1 - smooth(K.T, K.T + 0.8, K.t)); const a = -6.283 * (K.n || 0) * Math.min(1, K.t / (K.A || 1)); b.rotation.x = a - 1.42 * k; b.position.y = K.y + 0.12 * k + 0.9 * (1 - Math.cos(a)); b.position.z = -0.9 * Math.sin(a);   // head over heels about his belt
    if (K.t > K.T + 0.8) { b.rotation.x = b.position.y = b.position.z = 0; u.kb = null; KN.men.delete(u); }
  }
  for (const u of KN.veh) {
    const r = u.root, F = u.flip, R = u.rock; if (!UNITS.includes(u) || !F && !R) { KN.veh.delete(u); continue; }
    if (F) {
      if (F.t < 0) {   // the owner of the machine says whether it is destroyed
        if (u.alive) { if ((F.wait += dt) > 3) u.flip = null; continue; }
        if (R && R.base && R.last && r.quaternion.equals(R.last)) r.quaternion.copy(R.base); u.rock = null; u.popT = undefined; F.t = 0; F.q = r.quaternion.clone(); F.c = V3(0, u.m.half.y, 0).applyQuaternion(F.q).add(r.position);
        F.ax = V3(0, 0, -1).applyQuaternion(F.q); const top = V3().crossVectors(F.ax, V3(0, 1, 0)); if (top.dot(F.dir) < 0) F.ax.negate();
        F.a = Math.abs(Math.sin(u.pos.x * 12.9 + u.pos.z * 7.7)) < 0.5 ? Math.PI : Math.PI / 2; F.T = 0.9 + F.f * 0.7; F.L = (2.5 + 9 * F.f) * F.big * (u.cls === 'tank' ? 0.5 : 1);
        F.e = V3(F.c.x + F.dir.x * F.L, 0, F.c.z + F.dir.z * F.L); F.e.y = heightAt(F.e.x, F.e.z) + (F.a > 2 ? u.m.half.y : u.m.half.x) * 0.95;
      }
      F.t += dt; const s = Math.min(1, F.t / F.T); _knC.lerpVectors(F.c, F.e, s); _knC.y += Math.sin(s * Math.PI) * (1 + 2.5 * F.f) * F.big;
      _knQ.setFromAxisAngle(F.ax, F.a * s); r.quaternion.copy(F.q).premultiply(_knQ); r.position.copy(_knC).sub(_knA.set(0, u.m.half.y, 0).applyQuaternion(r.quaternion));
      if (s >= 1 && !F.done) { F.done = true; u.pos.set(F.e.x, heightAt(F.e.x, F.e.z), F.e.z); debris(F.e, 10, 5, 1); for (let i = 0; i < 12; i++) SMOKE.add(F.e.x + rand(-2, 2), u.pos.y + 0.4, F.e.z + rand(-2, 2), rand(-3, 3), rand(0.5, 2), rand(-3, 3), rand(1, 2.5), 1, 3.5, 0xb79f7c, 0xc8b89c, 0.6, 0, 1.4, 0); CAM.shake = Math.max(CAM.shake, clamp(8 / (camera.position.distanceTo(F.e) + 4), 0, 0.6)); }
      continue;
    }
    // rocking on the springs: added to the pose of this frame, never to its own result
    if (!(R.last && r.quaternion.equals(R.last))) R.base = r.quaternion.clone();
    R.t += dt; if (R.t > 2.4) { r.quaternion.copy(R.base); u.rock = null; continue; }
    _knQ.setFromAxisAngle(_knA.set(R.dir.z, 0, -R.dir.x), R.a * Math.exp(-R.t * 1.9) * Math.sin(R.t * 5.5)); r.quaternion.copy(R.base).premultiply(_knQ); R.last = r.quaternion.clone();
  }
}
// those the front has killed fly too, and lie where they fall
function knDead(u, w, P) {
  if (P < 25 || u.inVeh || knSafe(u.pos) || KN.dead.length > 60) return; const dx = u.pos.x - w.p.x, dz = u.pos.z - w.p.z, d = Math.hypot(dx, dz) || 1, f = Math.min(2.6, knF(w, P) * rand(0.8, 1.15));
  KN.dead.push({ u, x: dx / d * 14 * f, z: dz / d * 14 * f, vy: Math.min(12, 2 + 4.2 * f), y: 0, s: rand(-5, 5) });
}
function knDeadStep(dt) {
  for (let i = KN.dead.length - 1; i >= 0; i--) {
    const K = KN.dead[i], u = K.u; if (u.alive || !UNITS.includes(u) || u.inVeh) { KN.dead.splice(i, 1); continue; } if (!dt) continue;
    K.vy -= 9.8 * dt; K.y = Math.max(0, K.y + K.vy * dt); u.pos.x += K.x * dt; u.pos.z += K.z * dt; collideCircle(u.pos, 0.35, 1.7); inWorld(u.pos); const s = Math.max(0, 1 - dt * (K.y > 0.02 ? 0.5 : 5)); K.x *= s; K.z *= s;
    u.pos.y = heightAt(u.pos.x, u.pos.z) + K.y; u.root.position.copy(u.pos); if (K.y > 0) u.root.rotation.y = u.yaw = u.yaw + K.s * dt;
    if (K.vy < 0 && !K.y && Math.hypot(K.x, K.z) < 0.4) { const m = u.m; if (m && m.dP) { m.dP.sl = null; m.dDone = false; } KN.dead.splice(i, 1); }
  }
}
// how he comes down after a long flight: bones, and now and then the skull
function knLand(u, f) {
  if (!u.alive || u.god || u.isPlayer && CHEAT.god || !wdMan(u)) return; const c = u.isPlayer ? 1 : 0.6; if (f > 1) damage(u, Math.min((f - 1) * 14, u.hp - 6), 'blast', null); if (!u.alive) return; const L = u.m && u.m.arms ? wdSegs(u.m) : null;
  if (Math.random() < (f - 0.5) * 0.24 * c) wdBreak(u, 'head', 0, L && L[0]);
  if (Math.random() < (f - 0.5) * 0.3 * c) { const p = pick(['legL', 'legR', 'armL', 'armR']); wdBreak(u, p, 1, L && L.find(s => s[5] === p && s[6] === 1)); } if (u.isPlayer) { CAM.shake = Math.max(CAM.shake, Math.min(1.4, 0.5 * f)); SND.hurt(); }
}
const _knRoll = updatePlayer; updatePlayer = function (dt) {   // the sky and the ground change places
  if (KN.fall > 0 && KN.pow > 0 && !PL.onGround && (KN.vx || KN.vz) && PL.body && !PL.veh && !PL.swim) { const s = Math.max(0, 1 - dt * 0.5); KN.vx *= s; KN.vz *= s; PL.body.vel.x = KN.vx; PL.body.vel.z = KN.vz; }   // nothing to hold on to in the air
  _knRoll(dt); if (!(KN.fall > 0 && KN.pow > 0.6) || PL.onGround || PL.veh || PL.chute) return; KN.air += dt; const k = Math.min(1, KN.air * 2.5) * Math.min(1, KN.pow / 1.6); camera.rotation.z += Math.sin(KN.air * 3.6) * 0.75 * k; camera.rotation.x += Math.sin(KN.air * 2.6) * 0.3 * k;
};
const _knFrame = renderFrame; renderFrame = function (dt) { if (KN.dead.length) knDeadStep(GAME.state === 'pause' ? 0 : Math.min(0.1, dt || 0)); if (KN.men.size || KN.veh.size) knPose(GAME.state === 'pause' ? 0 : Math.min(0.1, dt || 0)); _knFrame(dt); };
const _knClear = clearWorld; clearWorld = function () { KN.L.length = 0; KN.dead.length = 0; KN.pow = 0; KN.roof.clear(); KN.on.value = 0; KN.men.clear(); KN.veh.clear(); KN.fall = 0; _knClear(); };

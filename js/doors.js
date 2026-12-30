'use strict';
// ======================= DOORS SEEN FROM OUTSIDE =======================
// The BMP, BTR, M113, Mi-8 and UH-1 are closed boxes. When their doors open (you open them from the inside, men get out or run to get in)
// an opening is laid over the hull: a pane that looks into the troop compartment, and the leaves swing, drop or slide away from it.
// p: the middle of the opening, ry: which way it looks, w h: its size, d: how deep the room is, L: [hinge: l r b, angle, width] or slide: metres
// r: the room behind it, width height depth; sit: men along its sides or on the bench at its far wall, and their scale
const DR = {
  type: {
    bmp: [{ p: [0, 1.15, 3.46], ry: 0, w: 2.3, h: 1.06, r: [2.3, 1.06, 2.6], sit: ['side', 0.78], L: [['l', 1.95, 1.15], ['r', 1.95, 1.15]] }],
    m113: [{ p: [0, 1.07, 2.71], ry: 0, w: 1.5, h: 1.2, r: [2.1, 1.24, 3], sit: ['side', 0.88], L: [['b', 1.93, 1.5]] }],
    btr: [-1, 1].map(s => ({ p: [s * 1.46, 1.2, -0.1], ry: s * Math.PI / 2, w: 0.66, h: 0.78, r: [2.6, 1.14, 1.9], sit: ['back', 0.82], L: [[s < 0 ? 'l' : 'r', 1.9, 0.66]] })),
    mi8: [{ p: [-1.26, 1.52, -4.55], ry: -Math.PI / 2, w: 0.9, h: 1.44, r: [3.4, 1.5, 2.3], sit: ['back', 1], slide: 0.98, sn: 1 }],
    uh1: [-1, 1].map(s => ({ p: [s * 1.27, 1.17, 0.55], ry: s * Math.PI / 2, w: 1.5, h: 1.3, r: [1.9, 1.34, 2.3], sit: ['back', 0.95], slide: s < 0 ? 1.45 : -1.45, sn: s < 0 ? 1 : 0 })),
  }, T: 0.9, hold: 5, far: 220, t: 0, sit: {},
};
// the room behind the pane: a ray from the eye through the pane to the walls, the floor and the benches of a box
function drMat(D) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }), [w, h, d] = D.r; m.customProgramCacheKey = () => 'drRoom'; m.onBeforeCompile = s => {
    s.uniforms.drS = { value: new THREE.Vector3(w / 2, h / 2, d) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 drP; varying vec3 drC;').replace('#include <begin_vertex>', '#include <begin_vertex>\ndrP = position; drC = -(modelViewMatrix[3].xyz * mat3(modelViewMatrix));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 drP; varying vec3 drC; uniform vec3 drS;').replace('#include <map_fragment>', `
      vec3 dq = normalize(drP - drC); dq = mix(dq, vec3(1e-4), vec3(lessThan(abs(dq), vec3(1e-4)))); vec2 dt = (sign(dq.xy) * drS.xy - drP.xy) / dq.xy; float dz = -drS.z / min(dq.z, -1e-4), tm = min(min(dt.x, dt.y), dz);
      vec3 h = drP + dq * tm, c = vec3(0.16, 0.17, 0.12); float hy = h.y / drS.y;
      if (tm == dt.y) c = dq.y < 0.0 ? vec3(0.07, 0.07, 0.062) : vec3(0.2, 0.21, 0.16); else c = hy > -0.42 && hy < -0.26 ? vec3(0.3, 0.2, 0.1) : hy > -0.2 && hy < 0.25 ? vec3(0.22, 0.15, 0.08) : hy <= -0.42 ? vec3(0.05) : vec3(0.17, 0.18, 0.13);
      c *= 0.75 + 0.25 * step(0.1, fract((tm == dz ? h.x : -h.z) / 0.7));
      diffuseColor.rgb *= c * (0.3 + 0.9 * exp(h.z * 1.1) + 0.35 * exp(-length(h - vec3(0.0, drS.y, -drS.z * 0.55)) * 1.4));`);
  }; return m;
}
// the men in that room: the hull is still there in front of them, so every vertex is drawn towards the eye along its own ray, into a thin
// layer on the pane. The picture is the same, the hull and the leaves hide what they should
function drMenMat(D) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'drMen'; m.onBeforeCompile = s => {
    s.uniforms.drS = { value: new THREE.Vector3(D.w / 2, D.h / 2, D.r[2]) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 drP; uniform vec3 drS;').replace('#include <project_vertex>', `
      vec3 q = (instanceMatrix * vec4(transformed, 1.0)).xyz, C = -(modelViewMatrix[3].xyz * mat3(modelViewMatrix)); float dp = clamp(-q.z / drS.z, 0.0, 1.0); q = C + (q - C) * ((0.02 - 0.017 * dp - C.z) / min(q.z - C.z, -1e-3)); drP = vec3(q.xy, C.z < 0.05 ? 99.0 : dp);
      vec4 mvPosition = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 drP; uniform vec3 drS;').replace('#include <map_fragment>', 'if (abs(drP.x) > drS.x || abs(drP.y) > drS.y || drP.z > 1.5) discard; diffuseColor.rgb *= 0.3 + 0.7 * exp(-drP.z * 1.6);');
  }; return m;
}
function drSit(side) {   // one sitting soldier as one mesh
  if (DR.sit[side]) return DR.sit[side]; const m = buildSoldier(side, 'ak', { hat: side === 'sov' ? 'helmet' : undefined }); sitPose(m); return DR.sit[side] = warModel(m, 0);
}
const _drO = new THREE.Object3D();
function drMen(par, side, mat, S) {   // S: [x, y, z, yaw, scale]
  const g = new THREE.InstancedMesh(drSit(side), mat, S.length); g.frustumCulled = false; g.castShadow = false; S.forEach((q, i) => { _drO.position.set(q[0], q[1], q[2]); _drO.rotation.set(0, q[3], 0); _drO.scale.setScalar(q[4]); _drO.updateMatrix(); g.setMatrixAt(i, _drO.matrix); }); g.count = 0; par.add(g); return g;
}
function drSeats(D) {
  const [w, h, d] = D.r, [how, k] = D.sit, L = [], y = -h / 2 - (k < 1 ? 0.06 : 0); if (how === 'side') for (let z = -0.55; z > -d + 0.3; z -= 0.6) for (const s of [-1, 1]) L.push([s * (w / 2 - 0.3), y, z, s * Math.PI / 2, k]);
  else for (let i = 0; i < Math.floor(w / 0.58); i++) L.push([(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.58, y, -d + 0.32, Math.PI, k]); return L;
}
// the big helicopters have a real hold behind the ramp: their men sit along its walls
function drHold(u, near) {
  const n = near && u.alive && !u.falling && (u.rampK || 0) > 0.02 && !cgIn(u).length && u.root.visible ? u.cargo || 0 : 0; if (!u.drH) { if (!n) return; const H = u.S.hold, S = []; for (let z = H.z - 0.6; z > H.z0 + 0.5; z -= 0.62) for (const s of [-1, 1]) S.push([s * (H.w - 0.34), H.y, z, s * Math.PI / 2, 1]); DR.fm = DR.fm || Object.assign(FARM.clone(), { color: new THREE.Color(0.42, 0.42, 0.42) }); u.drH = drMen(u.root, u.side, DR.fm, S); u.drH.receiveShadow = true; u.drN = S.length; }
  u.drH.count = Math.min(n, u.drN); u.drH.visible = n > 0;
}
function drMake(u) {
  const paint = M[u.type === 'uh1' || u.type === 'm113' ? 'wolive' : 'green'], R = grp(u.root), all = [];
  for (const D of DR.type[u.type]) {
    const g = grp(R, ...D.p), leaves = []; g.rotation.y = D.ry; D.mat = D.mat || drMat(D); D.mm = D.mm || drMenMat(D); const pane = new THREE.Mesh(new THREE.PlaneGeometry(D.w, D.h), D.mat); g.add(pane);
    const rim = grp(g); for (const s of [-1, 1]) { part(rim, BOX(0.05, D.h + 0.08, 0.07), paint, s * (D.w / 2 + 0.02), 0, 0); part(rim, BOX(D.w + 0.08, 0.05, 0.07), paint, 0, s * (D.h / 2 + 0.02), 0); } bake(rim);
    const leaf = (par, x, y, w, h) => { part(par, BOX(w, h, 0.06), paint, x, y, 0.035); for (const s of [-1, 1]) part(par, BOX(w * 0.82, 0.04, 0.03), M.steel, x, y + s * h * 0.36, 0.0); part(par, BOX(0.05, 0.22, 0.05), M.steel, x + w * 0.3, y, 0.085); };
    if (D.slide) { const q = grp(g); leaf(q, 0, 0, D.w, D.h); part(q, BOX(D.w * 0.5, D.h * 0.32, 0.02), M.glass, 0, D.h * 0.24, 0.07); bake(q); leaves.push({ q, s: D.slide }); }
    else for (const [e, a, w] of D.L) { const q = e === 'b' ? grp(g, 0, -D.h / 2, 0) : grp(g, (e === 'l' ? -1 : 1) * D.w / 2, 0, 0); if (e === 'b') leaf(q, 0, D.h / 2, w, D.h); else leaf(q, (e === 'l' ? 1 : -1) * w / 2, 0, w - 0.02, D.h); bake(q); leaves.push({ q, e, a }); }
    const S = drSeats(D); all.push({ g, leaves, sn: D.sn, n: S.length, men: drMen(g, u.side, D.mm, S) });
  }
  u.dr = { R, all };
}
const drWant = u => {   // are they open now?
  if (!u.alive || u.falling) return false; if (u.mirror || u.remote) return !!(u.net && u.net.fl & 2048);
  return PL.ride === u && PL.doorOpen || (u.drT || 0) > (GAME.t || 0);
};
function drTick(dt) {
  if ((DR.t -= dt) <= 0) {   // men on their way in hold the doors open
    DR.t = 0.4; for (const m of UNITS) if (m.brd && m.brd.v && DR.type[m.brd.v.type] && Math.hypot(m.pos.x - m.brd.v.pos.x, m.pos.z - m.brd.v.pos.z) < 14 && Math.abs(m.brd.v.speed) < 3) m.brd.v.drT = (GAME.t || 0) + 1.6;
  }
  for (const u of UNITS) {
    if (u.S && u.S.hold && u.m.ramp) { drHold(u, u.pos.distanceToSquared(camera.position) < 120 * 120); continue; } if (!DR.type[u.type]) continue; const w = u.drO = drWant(u); let k = u.drK || 0; if (!w && !k) continue; if (w && !k && !(u.mirror || u.remote)) SND.clank(u.pos);
    k = u.drK = clamp(k + (w ? dt : -dt) / DR.T, 0, 1); const near = u.pos.distanceToSquared(camera.position) < DR.far * DR.far; if (near && !u.dr) drMake(u); if (!u.dr) continue; u.dr.R.visible = near && k > 0; if (!u.dr.R.visible) continue;
    const e = k * k * (3 - 2 * k), sniper = u.snp && u.snp.g && u.snp.g.visible;
    for (const D of u.dr.all) { D.g.visible = !(D.sn && sniper); D.men.count = u.pos.distanceToSquared(camera.position) < 80 * 80 ? Math.min(D.n, u.cargo || 0) : 0; for (const l of D.leaves) if (l.s) { l.q.position.set(l.s * e, 0, Math.min(1, k * 5) * 0.07); } else if (l.e === 'b') l.q.rotation.x = l.a * e; else l.q.rotation.y = (l.e === 'l' ? -1 : 1) * l.a * e; }
  }
}
const _drUnits = updateUnits; updateUnits = function (dt) { _drUnits(dt); drTick(dt); };
const _drOut = unloadTroops; unloadTroops = function (v) { if (DR.type[v.type]) v.drT = (GAME.t || 0) + DR.hold; return _drOut(v); };
const _drJump = jumpOut; jumpOut = function (force) { const v = PL.ride; _drJump(force); if (v && DR.type[v.type]) v.drT = (GAME.t || 0) + 3; };

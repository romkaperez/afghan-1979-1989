'use strict';
// ======================= OUT OF THE WINDOW =======================
// Space at a window of a house in the city: over the sill, bent under the lintel, and down into the street; from the street or the roof of a porch
// the same way in. The fall is the usual one: from the second floor unhurt, from high up deadly. The player only.
const WJ = { s: null, noJ: false, in: false, up: 0.34, over: 0.5 };
function wjFind(B) {   // the window right in front of him
  if (!CT.on || !B || !B.alive || PL.veh || PL.ride || PL.armor || PL.swim || B.kb || PL.chute || wdFx(B).leg >= 2) return null;   // with a broken leg one only crawls
  for (const O of CT.O) {
    if (O.site || !O.W || ctGone(O) || B.pos.x < O.b.x0 - 1 || B.pos.x > O.b.x1 + 1 || B.pos.z < O.b.z0 - 1 || B.pos.z > O.b.z1 + 1) continue;
    const [a, w] = O.loc(B.pos), u = a - O.U, y = B.pos.y - CT.y; if (Math.abs(u) > O.E) continue;
    for (const e of [1, -1]) {
      const d = O.hD - e * w, out = d > 0; if (d > 1.35 || d < -0.95) continue; const k = Math.round(y / CT_FL); if (k < 0 || k >= O.n || Math.abs(y - k * CT_FL) > (out ? 0.3 : 0.5)) continue;
      for (const i of [-1, 0, 1]) {
        if (!i && (e < 0 || !k) || Math.abs(u - i * CT_BAY) > 0.85) continue; const p = O.W(O.U, 0, 0), q = O.W(O.U, e, 0), nx = q[0] - p[0], nz = q[2] - p[2], f = (-Math.sin(PL.yaw) * nx - Math.cos(PL.yaw) * nz) * (out ? 1 : -1);
        if (f > 0.6) return { O, e, out, k, u: O.U + i * CT_BAY + clamp(u - i * CT_BAY, -0.3, 0.3), y: CT.y + k * CT_FL + 0.87, nx, nz };
      }
    }
  }
  return null;
}
function wjGo(B, J) { const s = J.out ? 1 : -1, at = d => { const p = J.O.W(J.u, J.e * (J.O.hD + d), 0); return { x: p[0], z: p[2] }; }; WJ.s = { ...J, B, t: 0, p: { x: B.pos.x, y: B.pos.y, z: B.pos.z }, a: at(J.out ? -CT_TH - 0.1 : 0.1), b: at(J.out ? 0.48 : -CT_TH - 0.48), dir: s, cr: !!PL.crouchT }; PL.proneT = false; }
function wjStep(dt) {   // false: he is through
  const J = WJ.s, B = J.B; J.t += dt; const a = Math.min(1, J.t / WJ.up), b = clamp((J.t - WJ.up) / WJ.over, 0, 1), s = a * a * (3 - 2 * a);
  if (b > 0) { B.pos.x = lerp(J.a.x, J.b.x, b); B.pos.z = lerp(J.a.z, J.b.z, b); B.pos.y = J.y; } else { B.pos.x = lerp(J.p.x, J.a.x, s); B.pos.z = lerp(J.p.z, J.a.z, s); B.pos.y = lerp(J.p.y, J.y, Math.min(1, s * 1.25)); }
  return b < 1;
}
{ const f = collideCircle; collideCircle = function (p, ...a) { return WJ.in && p === WJ.s.B.pos ? false : f(p, ...a); }; }
{ const f = vlFloor; vlFloor = function (x, z, y) { return WJ.in ? WJ.s.B.pos.y : f(x, z, y); }; }
{ const f = updateOnFoot; updateOnFoot = function (dt, seat = null, ...r) {
  const B = PL.body; if (!KEY.Space) WJ.noJ = false; if (WJ.s && (WJ.s.B !== B || !B.alive || B.kb || seat || PL.veh || ctGone(WJ.s.O))) WJ.s = null;
  if (!WJ.s && !seat && KEY.Space && !WJ.noJ && PL.onGround && !RAG.drag && !RAG.noJ) { const J = wjFind(B); if (J) { wjGo(B, J); WJ.noJ = true; } }
  if (!WJ.s && !WJ.noJ) return f(dt, seat, ...r);
  const ks = ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].filter(k => KEY[k] && (WJ.s || k === 'Space')); for (const k of ks) KEY[k] = false;
  try {
    if (!WJ.s) return f(dt, seat, ...r); const J = WJ.s, go = wjStep(dt); B.vel.set(0, 0, 0); PL.vy = 0; PL.onGround = true; PL.crouchT = true; WJ.in = true; try { f(dt, seat, ...r); } finally { WJ.in = false; PL.crouchT = J.cr; }
    if (!go) { const v = J.out ? 1.9 : 0.6; B.vel.set(J.nx * J.dir * v, 0, J.nz * J.dir * v); PL.vy = 0; PL.onGround = false; WJ.s = null; }
  } finally { for (const k of ks) KEY[k] = true; }
}; }
{ const f = supPrompt; supPrompt = function (p) { const r = f(p); if (!CT.on || RAG.drag || WJ.s || !PL.onGround) return r; const J = wjFind(PL.body); return J ? Lx(J.out ? { ru: 'Пробел — вылезти в окно', uk: 'Пробіл — вилізти у вікно', en: 'Space — out of the window' } : { ru: 'Пробел — влезть в окно', uk: 'Пробіл — влізти у вікно', en: 'Space — in through the window' }) + (r ? ' · ' + r : '') : r; }; }

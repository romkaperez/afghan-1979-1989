'use strict';
// ======================= DAYLIGHT DOES NOT PASS THROUGH THE EARTH =======================
// The sun and the sky light everything alike, so a dugout was as bright as the field over it. Now under a roof daylight comes only through
// the way in and fades with every step from it, round the corners too; deeper down only lanterns, candles and torches give light.
// (the shader part is in shade.js)
const ulRoof = p => p.room || p.cov || p.D.k6 === 18 && p.d0 === p.d1;
function ulMap() {
  const U = UL.U, c = camera.position; U.fill(0); const L = PIT.list.filter(p => !p.pool && ulRoof(p) && Math.hypot(p.cx - c.x, p.cz - c.z) < 60); if (!L.length) return; shMap();
  const at = new Map(), row = []; for (const p of L) if (p.D.k6 === 18) at.set(p, { x: p.D.x - p.D.fx * VD.L, z: p.D.z - p.D.fz * VD.L, d: -2.2 });
  else for (const l of shLinks(p)) if (!ulRoof(l.q)) { const o = at.get(p); if (!o) { at.set(p, { x: l.x, z: l.z, d: 0 }); row.push(p); } }
  for (let i = 0; i < row.length && i < 300; i++) { const p = row[i], o = at.get(p); for (const l of shLinks(p)) if (ulRoof(l.q)) { const d = o.d + Math.hypot(l.x - o.x, l.z - o.z) + 0.6, e = at.get(l.q); if (!e || d < e.d - 0.05) { at.set(l.q, { x: l.x, z: l.z, d }); row.push(l.q); } } }
  const near = L.sort((a, b) => Math.hypot(a.cx - c.x, a.cz - c.z) - Math.hypot(b.cx - c.x, b.cz - c.z)).slice(0, UL.N); let n = 0, X = 0, Z = 0, r = 0; for (const p of near) { X += p.cx / near.length; Z += p.cz / near.length; }
  for (const p of near) {
    const ex = Math.abs(p.ax) * p.hl + Math.abs(p.az) * p.hw, ez = Math.abs(p.az) * p.hl + Math.abs(p.ax) * p.hw, o = at.get(p) || { x: p.cx, z: p.cz, d: 30 }; let top, sx = 0, sz = 0, h;
    if (p.cov) { const y = (a, b) => tnCeil(p, p.cx + a * ex * 0.98, p.cz + b * ez * 0.98); sx = (y(1, 0) - y(-1, 0)) / (1.96 * ex); sz = (y(0, 1) - y(0, -1)) / (1.96 * ez); top = y(0, 0) + 0.12; h = 3.1; }
    else { const R = p.D.roofs[0]; top = p.D.k6 === 18 ? p.D.c + 0.12 : (R ? R.y0 : groundH(p.cx, p.cz)) + 0.03; let lo = 1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) lo = Math.min(lo, groundH(p.cx + a * ex, p.cz + b * ez)); h = top - lo + p.d0 + 0.4; }
    U.set([p.cx, p.cz, ex + 0.07, ez + 0.07, top, h, o.x, o.z, o.d, sx, sz, 0], 4 + n * 12); n++; r = Math.max(r, Math.hypot(p.cx - X, p.cz - Z) + ex + ez + 0.5);
  }
  U.set([n, X, Z, r]);
}
const _ulFrame = renderFrame; renderFrame = function (dt) { if ((UL.t -= dt || 0) <= 0) { UL.t = 0.25; if (PIT.list.length || UL.U[0]) ulMap(); } return _ulFrame(dt); };

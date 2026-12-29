'use strict';
// ======================= GUARD =======================
// One mistake in one part of the battle must never stop the picture. Every part of the frame runs on its own: what fails is
// written down and skipped, the rest goes on and the picture is always drawn. F3 shows the last mistake next to the frame rate.
const GRD = { n: 0, last: '', log: {}, t: 0 };
function guardErr(name, e) {
  GRD.n++; const s = String(e && e.stack || e).replace(/(https?|file):\/\/\S*\/js\//g, '').replace(/\?v=\w+/g, ''), k = name + ': ' + s.split('\n').slice(0, 2).join(' ').slice(0, 160), L = GRD.log;
  GRD.last = k; if (L[k]) { L[k].n++; return; }   // the same mistake again: only counted, printing it every frame would be slow
  if (Object.keys(L).length > 30) return;
  L[k] = { n: 1, s: s.slice(0, 900) }; console.error(e);
  try { const A = JSON.parse(localStorage.getItem('afgan_err') || '[]'); A.push({ at: new Date().toISOString(), map: MISSION && MISSION.def ? MISSION.def.id : '', in: name, s: s.slice(0, 900) }); localStorage.setItem('afgan_err', JSON.stringify(A.slice(-15))); } catch (x) {}
}
function guard(name, f) { try { return f(); } catch (e) { guardErr(name, e); } }
// a soldier or a machine that fails again and again leaves the battle; the player's own never does
function guardUnit(u, e) {
  guardErr('unit ' + (u.type || u.kind), e); u.errN = (u.errN || 0) + 1;
  if (u.errN > 120 && !u.isPlayer && !u.player && !u.mirror && !u.remote && u !== PL.veh && u !== PL.ride && UNITS.includes(u)) removeUnit(u);
}
// a shell that fails in flight or in its burst is taken away, or it would burst again every frame
function guardProj(e) {
  guardErr('shell ' + (PROJ.cur ? PROJ.cur.type : ''), e); const p = PROJ.cur, i = PROJ.indexOf(p); PROJ.cur = null; if (i >= 0) PROJ.splice(i, 1); if (p && p.mesh) scene.remove(p.mesh);
}
function guardDraw(dt) {
  try { renderFrame(dt); } catch (e) { guardErr('picture', e); try { scene.autoUpdate = true; renderer.setRenderTarget(null); renderer.render(scene, camera); } catch (x) { guardErr('picture2', x); } }
}

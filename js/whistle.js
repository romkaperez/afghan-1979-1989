'use strict';
// ======================= THE WHISTLE OF THE KATYUSHA =======================
// A rocket of a Grad, an MLRS or a 107 mm battery is heard before it lands: a howl that falls in pitch and grows louder for the last seconds.
// Where and when it lands is worked out once, in advance, from its flight. Close by it means: run for cover. The nearest five are voiced.
const WH = { types: { r122: 1, r227: 0.8, r107: 1.12 }, T: 6.5, far: 260, near: 85, max: 5, t: 0, warn: -99, V: [], _p: V3() };
function whAim(p) {   // the point of impact and the time to it
  const q = p.pos.clone(), v = p.vel.clone(), g = p.S.g || 0, dt = 0.05; let t = 0; while (t < 40) { v.y -= g * dt; q.addScaledVector(v, dt); t += dt; if (q.y < heightAt(q.x, q.z)) break; } p.whP = q; p.whT = p.t + t;
}
function whVoice(p) {
  const C = AU.ctx, o = C.createOscillator(), o2 = C.createOscillator(), n = C.createBufferSource(), bp = C.createBiquadFilter(), a = C.createGain(), b = C.createGain(), g = C.createGain(), pan = C.createStereoPanner ? C.createStereoPanner() : null, k = WH.types[p.type] * rand(0.9, 1.1);
  o.type = 'sine'; o2.type = 'triangle'; a.gain.value = 0.4; o.connect(a); o2.connect(a); a.connect(g); n.buffer = AU.noise; n.loop = true; bp.type = 'bandpass'; bp.Q.value = 5; b.gain.value = 1.3; n.connect(bp); bp.connect(b); b.connect(g); g.gain.value = 0;
  if (pan) { g.connect(pan); pan.connect(AU.master); } else g.connect(AU.master); for (const s of [o, o2, n]) s.start(); return { p, o, o2, n, bp, g, pan, k };
}
function whStop(v) { const t = AU.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.02); for (const s of [v.o, v.o2, v.n]) try { s.stop(t + 0.15); } catch (e) { } setTimeout(() => (v.pan || v.g).disconnect(), 400); }
function whTick(dt) {
  if ((WH.t -= dt) > 0) return; WH.t = 0.05; const cam = camera.position, L = [];
  for (const p of PROJ) {
    if (!WH.types[p.type]) continue; if (!p.whP) whAim(p); const left = p.whT - p.t, d = Math.hypot(p.whP.x - cam.x, p.whP.z - cam.z); if (left > WH.T || left < 0 || d > WH.far) continue; L.push([d + left * 12, p, left, d]);
    const B = PL.body; if (d < WH.near && B && B.alive && left > 0.8 && GAME.t - WH.warn > 14 && !(PL.veh && isAir(PL.veh)) && !PL.ride && GAME.state === 'play') { WH.warn = GAME.t; HUD.warn(tr('rocketsWarn')); }
  }
  if (!AU.ctx) return; L.sort((a, b) => a[0] - b[0]); L.length = Math.min(L.length, WH.max);
  for (let i = WH.V.length - 1; i >= 0; i--) if (!L.some(l => l[1] === WH.V[i].p)) { whStop(WH.V[i]); WH.V.splice(i, 1); }
  const t = AU.ctx.currentTime, side = V3(1, 0, 0).applyQuaternion(camera.quaternion);
  for (const [, p, left, d] of L) {
    let v = WH.V.find(q => q.p === p); if (!v) { v = whVoice(p); WH.V.push(v); }
    const q = 1 - left / WH.T, f = lerp(2300, 620, q ** 1.4) * v.k, vol = 0.42 * (0.12 + 0.88 * q * q) / (1 + (d / 90) ** 1.5) * (PL.veh ? 0.45 : 1) / Math.sqrt(L.length);
    v.o.frequency.setTargetAtTime(f, t, 0.05); v.o2.frequency.setTargetAtTime(f * 1.012, t, 0.05); v.bp.frequency.setTargetAtTime(f * 1.4, t, 0.05); v.vol = vol;
    v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(vol, t, 0.05); v.g.gain.setTargetAtTime(0, t + 0.3, 0.05);   // a frozen game does not howl on
    if (v.pan) { WH._p.copy(p.pos).sub(cam).normalize(); v.pan.pan.setTargetAtTime(clamp(WH._p.dot(side), -1, 1) * 0.8, t, 0.05); }
  }
}
const _whUnits = updateUnits; updateUnits = function (dt) { _whUnits(dt); if (WH.V.length || PROJ.length) whTick(dt); };

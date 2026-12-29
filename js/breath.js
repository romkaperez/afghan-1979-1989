'use strict';
// ======================= BREATHING IN THE GAS MASK =======================
// The air is dragged in through the canister with a hiss and pushed out under the rubber flap, which rattles. At rest it is slow and
// heavy; running, wounds, sickness and fear make it quick, loud and hoarse. The glass mists in time with it (radsick.js).
// The men beside you are heard through their masks too.
const BRT = { ph: 0, T: 3.4, E: 0.3, st: 0, near: 0 };
function brtNoise(dst, t, D, f0, f1, Q, v, type = 'bandpass', flap = 0) {
  if (!sndRoom(dst, v)) return; const C = dst.context, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), all = [s, f, g]; s.buffer = AU.noise; s.loop = true; f.type = type; f.Q.value = Q;
  f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + D * 0.55); f.frequency.linearRampToValueAtTime(f0 * 0.9, t + D);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + D * 0.3); g.gain.linearRampToValueAtTime(v * 0.8, t + D * 0.62); g.gain.linearRampToValueAtTime(0, t + D); s.connect(f); f.connect(g);
  if (flap) { const h = C.createGain(), o = C.createOscillator(), a = C.createGain(); h.gain.value = 1 - flap * 0.5; a.gain.value = flap * 0.5; o.type = 'triangle'; o.frequency.setValueAtTime(31, t); o.frequency.linearRampToValueAtTime(19, t + D); o.connect(a); a.connect(h.gain); g.connect(h); h.connect(dst); o.start(t); o.stop(t + D + 0.05); all.push(h, o, a); } else g.connect(dst);
  sndCount(dst, ...all); s.start(t, Math.random() * 1.5); s.stop(t + D + 0.05);
}
function brtIn(dst, t, T, E, v) { const D = T * 0.42; burst(dst, t, 'bandpass', 2300, 2, 0.035, v * 0.5, 0.002); brtNoise(dst, t, D, 620, 1150 + 500 * E, 1.6, v * 1.5); brtNoise(dst, t, D, 2600, 3600, 0.9, v * 0.4); }
function brtOut(dst, t, T, E, v) {
  const D = T * 0.46; brtNoise(dst, t, D, 430, 300, 1.3, v * 2.1, 'bandpass', 0.7); brtNoise(dst, t, D * 0.9, 1250, 800, 0.9, v * 0.45); burst(dst, t + D, 'bandpass', 1400, 2, 0.04, v * 0.35, 0.002);
  if (E > 0.55) { tone(dst, t + 0.02, 'sawtooth', 118, 84, D * 0.7, v * 0.16 * (E - 0.3), D * 0.2); }   // hoarse when he is spent
}
function brtTick(dt, on) {   // on: the mask is on your face
  if (!on) { BRT.st = 0; BRT.ph = 0; } else {
    const B = PL.body, run = (B.spd || 0) > 4.2 ? 1 : (B.spd || 0) > 2 ? 0.4 : 0, to = clamp(0.28 + run * 0.6 + Math.max(0, 60 - B.hp) * 0.006 + (PL.supp || 0) * 0.12 + (B.kon || 0) * 0.15 + (typeof RS !== 'undefined' ? RS.st * 0.08 : 0), 0, 1);
    BRT.E += (to - BRT.E) * Math.min(1, dt * (to > BRT.E ? 0.35 : 0.09)); const E = BRT.E, T = BRT.T = lerp(3.7, 1.15, E); BRT.ph += dt / T;   // the breath comes back slowly after a run
    if (BRT.ph >= 1) { BRT.ph %= 1; BRT.st = 0; } if (AU.ctx && AU.out && GAME.state === 'play') {
      const v = 0.15 + 0.24 * E; if (BRT.st === 0) { BRT.st = 1; brtIn(AU.out, anow(), T, E, v); } else if (BRT.st === 1 && BRT.ph > 0.47) { BRT.st = 2; brtOut(AU.out, anow(), T, E, v); }
    }
  }
  if ((BRT.near -= dt) > 0) return; BRT.near = 1; if (!AU.ctx || GAME.state !== 'play' || typeof UNITS === 'undefined') return; let b = null, bd = 49;
  for (const u of UNITS) { if (u.isPlayer || !u.alive || !u.m || !u.m.afM || !u.m.afM.visible) continue; const d = camera.position.distanceToSquared(u.pos); if (d < bd) { b = u; bd = d; } } if (!b) return;
  const E = (b.spd || 0) > 3 ? 0.8 : 0.35, T = lerp(3.4, 1.3, E), s = spot(V3(b.pos.x, b.pos.y + 1.5, b.pos.z), 0.5, 9); BRT.near = T * rand(1, 1.15); if (s) { brtIn(s.n, s.t, T, E, 0.12); brtOut(s.n, s.t + T * 0.47, T, E, 0.12); }
}

'use strict';
// ======================= ECHO AND MUFFLED BANGS =======================
// A loud sound (a shell, a cannon, a rocket launcher, a machine gun) comes back from the mountains: separate slaps first, then a long dull tail.
// The bang itself is duller and softer than before (`AU.loud` in spot(), core.js), and a very close one leaves the ears stopped for a moment.
// All echoes share one convolver, so a big battle costs the same as a single shot.
const EH = { boom: 0.62, gun: 0.75, big: 0.6, mg: 0.3, sg: 0.4, in: null };
function ehIR(C) {   // what the slopes send back in three seconds
  const sr = C.sampleRate, n = Math.floor(sr * 3), b = C.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c), hits = [[0.34, 1], [0.52, 0.55], [0.83, 0.75], [1.21, 0.42], [1.66, 0.34], [2.2, 0.18]].map(([t, a]) => [t + (c ? 0.021 : 0) + Math.random() * 0.03, a * (0.85 + Math.random() * 0.3)]); let lp = 0, l2 = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; let e = t > 0.25 ? 0.11 * Math.exp(-(t - 0.25) * 1.7) : 0; for (const [h, a] of hits) if (t > h && t < h + 0.5) e += a * Math.min(1, (t - h) / 0.012) * Math.exp(-(t - h) * 15); const k = 0.3 - 0.075 * t; lp += ((Math.random() * 2 - 1) - lp) * k; l2 += (lp - l2) * k; d[i] = l2 * e * Math.min(1, (3 - t) * 3); }
  } return b;
}
function ehBus() {
  const C = AU.ctx; if (EH.in && EH.in.context === C) return EH.in; const g = C.createGain(), v = C.createConvolver(), f = C.createBiquadFilter(), o = EH.out = C.createGain(); v.normalize = true; v.buffer = ehIR(C); f.type = 'lowpass'; f.frequency.value = 950; o.gain.value = 0.38; g.connect(v); v.connect(f); f.connect(o); o.connect(AU.master); return EH.in = g;
}
const _ehSpot = spot; spot = function (pos, vol, maxD) {
  const s = _ehSpot(pos, vol, maxD); if (!s || !AU.loud || !(AU.load.n < 130)) return s;
  const C = AU.ctx, d = camera.position.distanceTo(pos), under = camera.position.y < heightAt(camera.position.x, camera.position.z) - 0.8, g = C.createGain(); g.gain.value = AU.loud * Math.min(3, 0.8 + d / 160) * (under ? 0.25 : 1); s.n.connect(g); g.connect(ehBus());   // far away the echo is almost all there is
  const free = s.n.free; s.n.free = () => { free(); g.disconnect(); }; return s;
};
const ehLoud = (k, f) => function (...a) { const o = AU.loud; AU.loud = typeof k === 'function' ? k(...a) : k; try { return f.apply(SND, a); } finally { AU.loud = o; } };
SND.boom = ehLoud(EH.boom, SND.boom); SND.cannon = ehLoud(EH.gun, SND.cannon); SND.shot = ehLoud((p, kind) => kind === 'big' ? EH.big : kind === 'mg' ? EH.mg : kind === 'sg' ? EH.sg : 0, SND.shot);
const _ehCannon = SND.cannon; SND.cannon = function (pos) { _ehCannon(pos); if (PL.body && PL.body.alive && !PL.veh) { const d = camera.position.distanceTo(pos); if (d < 30) PL.deaf = Math.max(PL.deaf, 1.3 * (1 - d / 40)); } };   // beside a tank that fires

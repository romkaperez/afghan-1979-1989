'use strict';
// ======================= AIRCRAFT ENGINES =======================
// Every aircraft has a voice of its own, built from layers: the roar of the exhaust, the hiss of the air, the whine of the
// compressor, a howl at one pitch, the afterburner with its crackle, and for the turboprops the beat of the blades. The whine is heard
// from the front, the roar from behind; an aircraft that flies past drops in pitch; inside the cockpit it is all muffled.
// v loudness · R how far it is heard · roar [Hz, loudness] · hiss [Hz, loudness] · hz the compressor's tone at full power and
// w its partials [ratio, loudness] · det how far the engines are out of step · howl [Hz, sharpness, loudness] · ab the afterburner
// prop: hz blade beats a second, out: the pitch of each engine beside it, v, two: the second propeller, cut: how harsh
const ENG = {
  mig15: { v: 0.8, R: 900, roar: [420, 0.7], hiss: [1500, 0.35], hz: 1850, w: [[1, 0.075], [2.02, 0.02]] },                        // VK-1: a centrifugal compressor, a clear whistle
  f86: { v: 0.8, R: 900, roar: [520, 0.75], hiss: [2100, 0.4], hz: 2500, w: [[1, 0.045], [1.5, 0.025]] },
  mig21: { v: 0.95, R: 1000, roar: [560, 0.95], hiss: [2600, 0.5], hz: 3300, w: [[1, 0.045], [0.5, 0.03]], ab: 1 },
  mig23: { v: 1.05, R: 1100, roar: [430, 1.1], hiss: [1900, 0.42], hz: 2700, w: [[1, 0.05], [1.34, 0.025]], ab: 1.15 },
  mig25: { v: 1.2, R: 1300, roar: [300, 1.45], hiss: [1300, 0.4], hz: 2050, w: [[1, 0.04], [0.67, 0.035]], det: 0.006, ab: 1.5 },   // two huge R-15s: a deep thunder
  su25: { v: 0.9, R: 900, roar: [620, 0.7], hiss: [2300, 0.5], hz: 2900, w: [[1, 0.075], [0.75, 0.05]], det: 0.009, howl: [980, 9, 0.5] },   // R-95 without an afterburner: it whistles and howls
  f4: { v: 1.1, R: 1200, roar: [480, 1.0], hiss: [1700, 0.4], hz: 2350, w: [[1, 0.045]], det: 0.007, howl: [420, 16, 2.2], ab: 1.2 },     // the famous moan of the J79
  f14: { v: 1.05, R: 1200, roar: [340, 1.2], hiss: [1250, 0.45], hz: 1600, w: [[1, 0.05], [2.4, 0.015]], det: 0.005, ab: 1.2 },
  tu22: { v: 1.2, R: 2600, roar: [260, 1.5], hiss: [1050, 0.42], hz: 1450, w: [[1, 0.05], [1.62, 0.025]], det: 0.005, ab: 1.4 },
  tu160: { v: 1.25, R: 2600, roar: [210, 1.8], hiss: [850, 0.38], hz: 1150, w: [[1, 0.045], [2.2, 0.018]], det: 0.004, ab: 1.6 },          // four NK-32s: the lowest and the smoothest
  b1b: { v: 1.2, R: 2600, roar: [330, 1.45], hiss: [1500, 0.5], hz: 1750, w: [[1, 0.035]], det: 0.006, howl: [150, 5, 1.0], ab: 1.5 },
  b52: { v: 1.1, R: 2600, roar: [380, 1.0], hiss: [2200, 0.45], hz: 2600, w: [[1, 0.075], [0.72, 0.05], [1.31, 0.03]], det: 0.013 },      // eight engines out of step: a beating whine
  il76: { v: 1.0, R: 1600, roar: [320, 1.0], hiss: [1700, 0.4], hz: 2100, w: [[1, 0.09], [1.5, 0.03]], det: 0.007 },
  c141: { v: 1.0, R: 1600, roar: [400, 0.9], hiss: [2500, 0.5], hz: 3050, w: [[1, 0.085], [0.6, 0.04]], det: 0.01 },
  an12: { v: 1.0, R: 1600, roar: [240, 0.7], hiss: [1200, 0.2], hz: 1750, w: [[1, 0.035]], prop: { hz: 72, out: [1, 1.009, 0.992, 1.015], v: 0.34, cut: 1100 } },
  c130: { v: 1.0, R: 1600, roar: [200, 0.65], hiss: [900, 0.16], hz: 1380, w: [[1, 0.025]], prop: { hz: 68, out: [1, 1.004, 0.996, 1.007], v: 0.38, cut: 800 } },
  // four NK-12s, eight propellers whose tips move faster than sound: 50 beats a second, each pair's blades crossing twice as often
  tu95: { v: 1.5, R: 3500, roar: [170, 1.1], hiss: [700, 0.22], hz: 1020, w: [[1, 0.022]], prop: { hz: 50, out: [1, 1.012, 0.985, 1.021], v: 0.42, two: 0.5, cut: 2400 } },
};
const ENG_K = (() => { const c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * 2.4); return c; })();
function engVoice(u) {
  const E = ENG[u.type], C = AU.ctx; if (!C || !E) return null;
  const g = C.createGain(), f = C.createBiquadFilter(), p = C.createStereoPanner ? C.createStereoPanner() : null; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 800;
  const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = E.prop ? 38 : 70; hp.Q.value = 0.6; g.connect(hp); hp.connect(f);   // no rumble that only shakes the speakers
  if (p) { f.connect(p); p.connect(AU.master); } else f.connect(AU.master);
  const v = { g, f, p, kind: 'eng', E, u, oscs: [], tones: [], props: [] };
  const gain = (x, to) => { const q = C.createGain(); q.gain.value = x; q.connect(to); return q; };
  const noise = rate => { const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; n.playbackRate.value = rate; n.start(0, Math.random() * 1.9); v.oscs.push(n); return n; };
  const filt = (src, type, hz, q, to) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.Q.value = q; src.connect(b); b.connect(to); return b; };
  const osc = (type, hz, to) => { const o = C.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(to); o.start(); v.oscs.push(o); return o; };
  const n = noise(1); v.back = gain(1, g); v.front = gain(1, g);
  v.roarG = gain(0, v.back); v.roar = filt(n, 'lowpass', E.roar[0], 0.6, v.roarG); v.hissG = gain(0, g); v.hiss = filt(n, 'bandpass', E.hiss[0], 0.5, v.hissG);
  for (const [k, a] of E.w) for (const d of E.det ? [1 - E.det, 1 + E.det] : [1]) { const q = gain((E.det ? 0.6 : 1) * a * 2.1, v.front); v.tones.push([osc(k > 1.2 ? 'sine' : 'triangle', E.hz * k * d, q).frequency, k * d]); }
  if (E.howl) { v.howlG = gain(0, g); v.howl = filt(n, 'bandpass', E.howl[0], E.howl[1], v.howlG); }
  if (E.ab) {   // the burner: a low rumble torn by a slow random crackle
    v.abG = gain(0, v.back); const am = gain(0.75, v.abG); filt(n, 'lowpass', 150, 0.9, am); filt(n, 'bandpass', 620, 0.6, gain(1.5, am)); const slow = noise(0.09), lg = gain(1.1, am.gain); filt(slow, 'lowpass', 45, 0.5, lg);
  }
  if (E.prop) {
    const P = E.prop; v.propG = gain(0, g); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = P.cut; lp.Q.value = 0.8; v.propF = lp;
    const hs = C.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 230; hs.gain.value = P.two ? 13 : 7; lp.connect(hs); hs.connect(v.propG);   // the rasp of the blades, heard on small speakers too
    const sh = C.createWaveShaper(); sh.curve = ENG_K; sh.connect(lp);
    for (const o of P.out) { v.props.push([osc('sawtooth', P.hz * o, gain(0.3, sh)).frequency, o]); if (P.two) v.props.push([osc('square', P.hz * 2 * o * 1.003, gain(P.two * 0.3, sh)).frequency, o * 2.006]); }
    const am = noise(0.05), lg = gain(P.two ? 0.5 : 0.2, v.propG.gain); filt(am, 'lowpass', 9, 0.5, lg);   // the air shakes it
  }
  slowRate(f.frequency, p && p.pan, v.roar.frequency, v.hiss.frequency, v.howl && v.howl.frequency, v.propF && v.propF.frequency);
  return v;
}
const _engF = V3(), _engT = V3();
function engSet(v, pos, vol, rate) {
  const t = anow(); if (t > (v.nx ?? -1) || v.nx === undefined) v.nx = t + 0.04; else return;   // 25 times a second is enough
  const E = v.E, u = v.u, set = (q, x, k = 0.12) => q.setTargetAtTime(x, t, k), d = camera.position.distanceTo(pos), own = u === PL.veh && d < 120;
  // the pitch of a passing aircraft: from how fast the distance changes
  if (v.lt !== undefined && t > v.lt) { const vr = clamp((v.ld - d) / (t - v.lt), -330, 260); v.dop = lerp(v.dop ?? 1, own ? 1 : clamp(343 / (343 - vr), 0.62, 1.7), Math.min(1, (t - v.lt) * 5)); }
  if (v.lt === undefined || t > v.lt) { v.lt = t; v.ld = d; }
  const dp = v.dop ?? 1, r = clamp(rate, 0, 1.2), sp = lerp(0.5, 1, Math.min(1, r)), inside = own && u.m.cock && u.m.cock.visible, burn = !!(E.ab && u.ab && u.ab[0] && u.ab[0].visible);
  _engT.copy(camera.position).sub(pos).normalize(); const front = own ? 0.15 : _engF.set(0, 0, -1).applyEuler(u.root.rotation).dot(_engT);
  set(v.g.gain, 0.75 * E.v * vol * (inside ? 0.6 : 1) / (1 + d / (E.prop ? 75 : 55)) ** 1.1);
  set(v.f.frequency, clamp((inside ? 1500 : 12000) / (1 + d / (E.prop ? 260 : 160)), 260, 12000));
  if (v.p) { _v1.copy(pos).sub(camera.position); const rx = Math.cos(camera.rotation.y), rz = -Math.sin(camera.rotation.y); set(v.p.pan, d > 1 && !own ? clamp((_v1.x * rx + _v1.z * rz) / d * lrSign(), -0.8, 0.8) : 0); }
  set(v.back.gain, 1 - 0.45 * front); set(v.front.gain, 1 + 0.7 * front);
  set(v.roar.frequency, E.roar[0] * (0.45 + 0.75 * r) * dp, 0.2); set(v.roarG.gain, E.roar[1] * (0.18 + 0.82 * r ** 1.5), 0.2);
  set(v.hiss.frequency, E.hiss[0] * (0.6 + 0.45 * r) * dp, 0.2); set(v.hissG.gain, E.hiss[1] * 3.4 * (0.25 + 0.6 * r), 0.2);
  for (const [q, k] of v.tones) set(q, E.hz * k * sp * dp, 0.35);
  if (v.howl) { set(v.howl.frequency, E.howl[0] * (0.75 + 0.3 * r) * dp, 0.3); set(v.howlG.gain, E.howl[2] * 1.8 * Math.max(0, 1 - Math.abs(r - 0.7) * 1.6), 0.3); }
  if (v.abG) set(v.abG.gain, burn ? E.ab * 0.75 : 0, burn ? 0.12 : 0.25);
  if (v.propG) { const P = E.prop, k = lerp(0.72, 1, Math.min(1, r * 2.2)); for (const [q, o] of v.props) set(q, P.hz * o * k * dp, 0.4); set(v.propG.gain, P.v * (0.4 + 0.75 * Math.min(1, r)), 0.25); set(v.propF.frequency, P.cut * (0.5 + 0.7 * Math.min(1, r)), 0.25); }
}
const _engSetVoice = setVoice;
setVoice = function (v, pos, vol, rate) { if (v && v.kind === 'eng') engSet(v, pos, vol, rate); else _engSetVoice(v, pos, vol, rate); };
const _engSound = engineSound;
engineSound = function (u, rate) {
  const E = ENG[u.type]; if (!E) return _engSound(u, rate); if (!AU.ctx || !u.alive) return;
  const d = camera.position.distanceTo(u.pos); if (d < E.R && !u.voice) u.voice = engVoice(u); if (d > E.R + 100 && u.voice) { killVoice(u.voice); u.voice = null; }
  if (u.voice) setVoice(u.voice, u.pos, u.player && u === PL.veh ? 0.55 : 1.3, rate);
};

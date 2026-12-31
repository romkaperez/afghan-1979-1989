'use strict';
// ======================= THE SOLDIERS SHOUT =======================
// The men of both sides call out what happens to them: an enemy seen, a grenade, a wound, a new magazine, a man lost. Ten voices speak Russian for the Soviet
// side, six Pashto for the mujahideen; a man keeps his own. It is heard from where he stands, so it also gives him away. The talk on the net and the orders at the drop have a voice too.
// Only sound: nothing new is written on the screen. Recordings: yells.js (YELL_DATA), decoded one by one when first needed.
const YL = { men: { sov: 10, muj: 6 }, far: 110, vol: 2.3, buf: new Map(), ctx: null, last: {}, t: 0, busy: 0, n: Math.floor(Math.random() * 10), q: [], tick: 0, air: 0, calm: 30, net: null, seen: new WeakSet(), p: V3() };
YL.gap = { see: 5, fire: 6, cover: 7, reload: 5, nade: 2.5, throw: 2, hit: 3, medic: 7, down: 4, kill: 4, go: 7, tank: 12, air: 25, shell: 8, near: 9, calm: 40 };   // seconds before one side shouts the same again
YL.first = { nade: 3, shell: 3, throw: 2, hit: 2, air: 2, tank: 2, down: 1, medic: 1, calm: -1 };   // these may cut in sooner
function ylClip(id, then) {   // the buffer, trimmed of silence and evened out; the first time it is made on the way
  const C = AU.ctx; if (YL.ctx !== C) { YL.ctx = C; YL.buf.clear(); } const b = YL.buf.get(id); if (b) { if (b.duration) then(b); return; } if (!YELL_DATA[id]) return; YL.buf.set(id, {});
  const raw = atob(YELL_DATA[id]), a = new Uint8Array(raw.length), t0 = performance.now(); for (let i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i);
  C.decodeAudioData(a.buffer).then(b => {
    const d = b.getChannelData(0); let s = 0, e = d.length - 1, pk = 0.05; while (s < e && Math.abs(d[s]) < 0.012) s++; while (e > s && Math.abs(d[e]) < 0.012) e--; s = Math.max(0, s - 200); e = Math.min(d.length - 1, e + 900);
    for (let i = s; i <= e; i++) pk = Math.max(pk, Math.abs(d[i])); const o = C.createBuffer(1, e - s + 1, b.sampleRate), q = o.getChannelData(0); for (let i = s; i <= e; i++) q[i - s] = Math.tanh(d[i] / pk * 1.8) * 0.95;
    YL.buf.set(id, o); if (performance.now() - t0 < 700) then(o);
  }).catch(() => YL.buf.delete(id));
}
const ylMan = u => u && u.kind === 'man' && !u.isPlayer && !u.rplayer && !u.remote && !u.inVeh && !u.chute;
// a man shouts; later: seconds from now
function ylSay(u, key, later = 0) {
  if (!ylMan(u) || !u.alive || !AU.ctx || AU.ctx.state !== 'running' || GAME.state !== 'play') return false; if (later > 0) { if (YL.q.length < 12) YL.q.push([later, u, key]); return true; }
  const now = anow(), d = camera.position.distanceTo(u.pos), pr = YL.first[key] || 0, k = u.side + key; if (d > YL.far || now < (YL.last[k] || 0) || now < YL.t - pr * 0.35 || now < (u.ylT || 0) && pr < 2 || YL.busy >= 4) return false;
  if (u.ylV === undefined) { u.ylV = YL.n++ % (YL.men[u.side] || 10); u.ylP = rand(0.95, 1.05); } YL.last[k] = now + YL.gap[key] * rand(0.8, 1.3); YL.t = now + 0.9; u.ylT = now + 4;
  ylClip((u.side === 'muj' ? 'p_' : '') + key + '_' + u.ylV, b => {
    const s = spot(YL.p.copy(u.pos).setY(u.pos.y + 1.5), key === 'calm' ? YL.vol * 0.35 : YL.vol, YL.far + 10); if (!s) return; const C = AU.ctx, q = C.createBufferSource(), hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 170;
    q.buffer = b; q.playbackRate.value = u.ylP; q.connect(hp); hp.connect(s.n); sndCount(s.n, q, hp); const end = q.onended; YL.busy++; q.onended = () => { YL.busy--; end(); }; q.start(s.t);
  }); return true;
}
function ylNear(p, R, f) { let b = null, m = R * R; for (const u of UNITS) if (u.alive && ylMan(u) && (!f || f(u))) { const d = u.pos.distanceToSquared(p); if (d < m) { m = d; b = u; } } return b; }

// ---- what makes them shout ----
{ const f = updateMan; updateMan = function (u, dt) {
  const A = u.ai, t0 = A && A.target, r0 = A && A.run, b0 = A ? A.burst : 0; f(u, dt); if (!A || !u.alive || !ylMan(u) || camera.position.distanceToSquared(u.pos) > YL.far * YL.far) return; const T = A.target;
  if (T && T !== t0) { if (!t0) ylSay(u, isAir(T) ? 'air' : T.kind === 'veh' && T.cls === 'tank' ? 'tank' : 'see', 0); }
  else if (T) {
    if (b0 > 0 && !(A.burst > 0) && (u.ylB = (u.ylB || 0) + 1) >= 6) { u.ylB = 0; if (Math.random() < 0.7) ylSay(u, 'reload'); }   // about a magazine
    else if (A.run && !r0) ylSay(u, Math.random() < 0.5 ? 'cover' : 'go'); else if (Math.random() < dt * 0.06) ylSay(u, u.squad && u.squad.duck > GAME.t ? 'near' : 'fire');
  }
}; }
{ const f = launch; launch = function (type, o, v, owner, target) { const p = f(type, o, v, owner, target); if (owner && /^(grenade|gr_)/.test(type)) ylSay(owner, 'throw', 0.02); return p; }; }
{ const f = damage; damage = function (u, amount, ...a) { const h = u && u.hp, r = f(u, amount, ...a); if (u && u.alive && h - u.hp > 6 && ylMan(u) && !(GAME.t < u.ylH)) { u.ylH = GAME.t + 12; if (ylSay(u, 'hit', 0.15) && u.hp < u.maxHp * 0.45) ylSay(u, 'medic', rand(3, 6)); } return r; }; }
{ const f = kill; kill = function (u, from, kind) {
  const was = u && u.alive, r = f(u, from, kind); if (!was || u.alive || u.kind !== 'man') return r;
  if (from && from !== u && from.side !== u.side && ylMan(from) && Math.random() < 0.6) ylSay(from, 'kill', rand(0.5, 1)); if (Math.random() < 0.6) { const m = ylNear(u.pos, 25, q => q.side === u.side && q !== u); if (m) ylSay(m, 'down', rand(0.8, 1.6)); } return r;
}; }
function ylTick(dt) {
  for (let i = YL.q.length - 1; i >= 0; i--) if ((YL.q[i][0] -= dt) <= 0) { const [, u, k] = YL.q.splice(i, 1)[0]; ylSay(u, k); }
  if ((YL.tick -= dt) > 0) return; YL.tick = 0.25; const c = camera.position;
  for (const p of PROJ) {   // a grenade at their feet, a rocket on its way down
    if (YL.seen.has(p)) continue; const g = /^(grenade|gr_)/.test(p.type), at = g ? p.t > 0.5 ? p.pos : null : p.whP && p.whT - p.t < 3 ? p.whP : null; if (!at || at.distanceToSquared(c) > 160 * 160) continue;
    const u = ylNear(at, g ? 9 : 45, g ? q => q !== p.owner : null); if (u) { YL.seen.add(p); ylSay(u, g ? 'nade' : 'shell'); }
  }
  if ((YL.air -= 0.25) <= 0) { YL.air = 1.5; for (const a of UNITS) if (a.alive && isAir(a) && a.pos.distanceToSquared(c) < 450 * 450 && a.pos.y - heightAt(a.pos.x, a.pos.z) < 260 && (a.vel ? a.vel.lengthSq() > 100 : true)) { const u = ylNear(c, 70, q => enemyOf(q, a)); if (u) { ylSay(u, 'air'); break; } } }
  if ((YL.calm -= 0.25) <= 0) { YL.calm = rand(45, 100); const u = ylNear(c, 18, q => q.side === PL.side && q.ai && !q.ai.target && !(q.ai.alert > 0)); if (u) ylSay(u, 'calm'); }
}

// ---- the net and the orders: the voice of what the radio writes ----
{ const f = RADIO.say; RADIO.say = function (text, o) { const id = YELL_TEXT[text], n = RADIO.q.length, r = f.call(RADIO, text, o); if (id) { const m = RADIO.q[RADIO.q.length - 1]; if (m && (RADIO.q.length > n || o && o.shout)) m.yl = id; } return r; };
  RADIO.shout = t => RADIO.say(t, { shout: true }); }
function ylNet(id, shout) {
  if (!AU.ctx || AU.ctx.state !== 'running') return; if (YL.net) { try { YL.net.stop(); } catch (e) { } YL.net = null; }
  ylClip(id, b => {
    if (COCKPIT.cur && !shout) return; const C = AU.ctx, t = anow() + 0.08, s = C.createBufferSource(), hp = C.createBiquadFilter(), lp = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; hp.type = 'highpass'; lp.type = 'lowpass'; hp.frequency.value = shout ? 160 : 420; lp.frequency.value = shout ? 7000 : 2700;
    g.gain.value = (shout ? 0.6 : 0.3) * (1 - Math.min(0.7, (PL.deaf || 0) * 0.4)); s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(AU.master); YL.net = s; let ns = null;
    if (!shout) { ns = C.createBufferSource(); const nf = C.createBiquadFilter(), ng = C.createGain(); ns.buffer = AU.noise; ns.loop = true; nf.type = 'bandpass'; nf.frequency.value = 2000; nf.Q.value = 0.6; ng.gain.value = 0.1; ns.connect(nf); nf.connect(ng); ng.connect(g); ns.start(t - 0.05); burst(g, t - 0.06, 'bandpass', 2600, 0.9, 0.07, 0.5); burst(g, t + b.duration, 'bandpass', 1900, 0.9, 0.12, 0.4); }
    s.onended = () => { if (YL.net === s) YL.net = null; if (ns) try { ns.stop(); } catch (e) { } setTimeout(() => g.disconnect(), 300); }; s.start(t);
    const m = RADIO.cur; if (m && m.yl === id) m.ylH = b.duration + 0.4;   // the line stays until it has been said
  });
}
{ const f = RADIO.update; RADIO.update = function (dt) {
  const was = RADIO.cur; f.call(RADIO, dt); const m = RADIO.cur; if (m && m !== was && m.yl) ylNet(m.yl, m.shout); if (m && m.ylH > 0) { m.ylH -= dt; if (m.i >= m.text.length && m.hold < m.ylH) m.hold = m.ylH; }
  if (GAME.state === 'play') ylTick(dt); else YL.q.length = 0;
}; }

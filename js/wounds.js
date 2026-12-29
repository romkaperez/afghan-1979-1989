'use strict';
// ======================= WOUNDS =======================
// A bullet or a splinter leaves a wound exactly where it struck: on the man himself, and on the figure that stands in place of the
// health bar. Open wounds bleed until they are dressed (H). A hit leg limps, a broken one only lets you crawl until it is
// splinted; with a hit left arm you reload slowly, with a hit right arm you cannot shoot. Shells throw splinters far beyond their blast.
// Everyone carries three bandages and one home-made splint. The medic carries more of them, kits against concussion, adrenaline that
// brings back a man who fell less than 15 seconds ago, and a field bed that he digs into the ground.
const WD = { t: 0, h: null, L: [], beds: [], rev: 0, tick: 0, bed: 0, cul: 0, say: 0, max: 60, back: 15, look: null, geo: new Map() };
const WD_KIT = { bandage: 3, splints: 1, adr: 0, kon: 0, beds: 0 }, WD_MED = { bandage: 10, splints: 4, adr: 3, kon: 3, beds: 1 };
const WD_TIME = { band: 3, splint: 5, kon: 3.5, adr: 3 }, WD_ITEM = { band: 'bandage', splint: 'splints', kon: 'kon', adr: 'adr' };
const WD_PART = { head: { ru: 'голова', uk: 'голова', en: 'head' }, chest: { ru: 'грудь', uk: 'груди', en: 'chest' }, belly: { ru: 'живот', uk: 'живіт', en: 'belly' }, armL: { ru: 'левая рука', uk: 'ліва рука', en: 'left arm' }, armR: { ru: 'правая рука', uk: 'права рука', en: 'right arm' }, legL: { ru: 'левая нога', uk: 'ліва нога', en: 'left leg' }, legR: { ru: 'правая нога', uk: 'права нога', en: 'right leg' } };
const wdLimb = p => p[0] === 'a' || p[0] === 'l', wdMan = u => u && u.kind === 'man', wdFriend = u => wdMan(u) && u !== PL.body && u.side === PL.side && !u.inVeh && !u.chute;

// ---- where the ray strikes the man: which bone, and the point on its surface ----
const _wdM = new THREE.Matrix4(), _wdO = V3(), _wdD = V3();
function wdSegs(m) {
  return [[m.head, -0.08, 0.13, 0.102, 0.112, 'head'], [m.torso, 0, 0.6, 0.205, 0.158, 'chest'],
    [m.arms[0].sh, -0.3, 0.03, 0.06, 0.063, 'armL', 0], [m.arms[0].el, -0.38, 0, 0.049, 0.051, 'armL', 1], [m.arms[1].sh, -0.3, 0.03, 0.06, 0.063, 'armR', 0], [m.arms[1].el, -0.38, 0, 0.049, 0.051, 'armR', 1],
    [m.legs[0].th, -0.45, 0, 0.093, 0.1, 'legL', 0], [m.legs[0].kn, -0.42, 0, 0.077, 0.084, 'legL', 1], [m.legs[1].th, -0.45, 0, 0.093, 0.1, 'legR', 0], [m.legs[1].kn, -0.42, 0, 0.077, 0.084, 'legR', 1]];
}
function wdFind(u, at, dir, head) {
  const m = u.m; if (!m || !m.arms || !m.legs || !m.torso || !m.head) return null;
  const me = u.isPlayer; if (me) { m.root.position.copy(u.pos); m.root.rotation.y = PL.yaw; animSoldier(m, 0, 0, u.crouch || u.prone, clamp(PL.pitch, -0.6, 0.6), true, false); }
  const y = at.y - u.pos.y, o = V3(at.x, u.pos.y + (u.prone ? 1 + y * 1.5 : y), at.z), d = V3().copy(dir).normalize(); if (u.prone) { d.y = 0; d.normalize(); }
  m.root.updateMatrixWorld(true); let best = null, bs = 1e9;
  for (const S of wdSegs(m)) {
    if (head && S[5] !== 'head') continue; if (!head && S[5] === 'head' && u.kind === 'man' && head === false) continue;
    _wdM.copy(S[0].matrixWorld).invert(); _wdO.copy(o).applyMatrix4(_wdM); _wdD.copy(d).transformDirection(_wdM);
    const q = _wdD.x * _wdD.x + _wdD.z * _wdD.z; let t = q > 1e-6 ? -(_wdO.x * _wdD.x + _wdO.z * _wdD.z) / q : 0, Y = _wdO.y + t * _wdD.y, x = _wdO.x + t * _wdD.x, z = _wdO.z + t * _wdD.z;
    const c = clamp(Y, S[1], S[2]), e = Math.hypot(x / S[3], z / S[4], (Y - c) / S[3]), s = e < 1 ? t - 10 : e;   // the first of those it goes through, or else the nearest
    if (s < bs) { bs = s; const l = Math.sqrt(q) || 1, k = Math.min(0.92, Math.hypot(x / S[3], z / S[4])), a = Math.atan2(z / S[4], x / S[3]), b = Math.sqrt(1 - k * k); let nx = Math.cos(a) * k - _wdD.x / l * b, nz = Math.sin(a) * k - _wdD.z / l * b; const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n; best = { S, x: nx * S[3], y: clamp(c, S[1] + 0.055, S[2] - 0.065), z: nz * S[4], nx, nz }; }
  }
  if (!best) return null; const S = best.S, part = S[5] === 'chest' && best.y < 0.27 ? 'belly' : S[5]; return Object.assign(best, { part, low: S[6] || 0 });
}

// ---- what is seen on the man: the wound, the bandage, the splint ----
const WD_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), WD_CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
const wdRnd = s => { const a = Math.sin(s * 127.1 + 11.7) * 43758.5; return a - Math.floor(a); };
function wdMesh(pos, col, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// a hole with torn edges, blood soaked into the cloth round it and running down; a splinter tears a long gash and may stick out of it.
// It lies on a surface of radius R: z points out of the body, y up
function wdHole(frag, R, v) {
  const key = 'h' + frag + R + v; if (WD.geo.has(key)) return WD.geo.get(key);
  const P = [], C = [], I = [], n = 18, sx = frag ? 1.9 : 1, sy = frag ? 0.75 : 1, tilt = frag ? wdRnd(v) * 2.4 : 0, ct = Math.cos(tilt), st = Math.sin(tilt);
  const rows = [[0, 0.0012, [0.012, 0.001, 0.001]], [0.0065, 0.0014, [0.025, 0.001, 0.001]], [0.0105, 0.0028, [0.13, 0.007, 0.005]], [0.0145, 0.0062, [0.2, 0.022, 0.015]], [0.02, 0.004, [0.085, 0.004, 0.003]], [0.034, 0.0032, [0.055, 0.003, 0.002]], [0.052, 0.0012, [0.034, 0.004, 0.003]]];
  const bend = (x, y, z) => { const a = x / R, r = R + z; return [Math.sin(a) * r, y, Math.cos(a) * r - R]; };
  rows.forEach(([r, z, c], j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, w = 1 + (j > 1 ? 0.42 : 0.1) * (wdRnd(v * 31 + i + (j > 3 ? 0 : 50)) - 0.45), e = j < 5 ? 1 : 0.62, X = Math.cos(a) * r * w * (1 + (sx - 1) * e), Y = Math.sin(a) * r * w * (1 + (sy - 1) * e); P.push(...bend(X * ct - Y * st, X * st + Y * ct, z)); C.push(...c); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  for (let k = 0; k < 3; k++) {   // the runs of blood
    const x = (k - 1) * 0.016 + (wdRnd(v + k) - 0.5) * 0.01, L = 0.06 + wdRnd(v * 3 + k) * 0.09, w = 0.0035 + wdRnd(v * 5 + k) * 0.003, b = P.length / 3;
    for (let i = 0; i <= 6; i++) { const y = -0.012 - L * i / 6, u = w * (i === 6 ? 1.5 : 1 - i * 0.07), h = 0.0022, q = x + Math.sin(i * 1.3 + v) * 0.002; for (const s of [-1, 0, 1]) { P.push(...bend(q + s * u, y, s ? 0.0008 : h)); C.push(0.08, 0.004, 0.003); } }
    for (let i = 0; i < 6; i++) for (const s of [0, 1]) { const a = b + i * 3 + s; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  if (frag) { const b = P.length / 3; for (const q of [[-0.007, -0.003, -0.004], [0.007, -0.002, -0.004], [0.001, 0.006, -0.004], [0.004, 0.004, 0.024], [-0.004, 0.009, 0.017]]) { P.push(...q); C.push(0.23, 0.24, 0.25); } for (const t of [[0, 1, 3], [1, 2, 3], [2, 4, 3], [2, 0, 4], [0, 3, 4]]) I.push(...t.map(i => b + i)); }
  const g = wdMesh(P, C, I); WD.geo.set(key, g); return g;
}
// turns of gauze round the limb with a red spot soaking through
function wdBand(rx, rz, h, turns, sp) {
  const key = ['b', rx, rz, h, turns, sp].join(); if (WD.geo.has(key)) return WD.geo.get(key);
  const P = [], C = [], I = [], n = 24, m = turns * 4;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const a = i / n * 6.283, y = -h / 2 + h * j / m, k = j % 4, r = 1.06 + (k === 0 ? 0 : k === 1 ? 0.075 : k === 2 ? 0.055 : 0.02), da = Math.atan2(Math.sin(a - sp), Math.cos(a - sp)), q = Math.exp(-((da * rx) ** 2 + y * y) / (h * h * 0.055)) * (sp > -9 ? 1 : 0), d = 0.9 + 0.08 * wdRnd(i * 7 + j);
    P.push(Math.cos(a) * rx * r, y + Math.sin(a + 1) * h * 0.06, Math.sin(a) * rz * r); C.push(lerp(0.43 * d, 0.17, q), lerp(0.4 * d, 0.01, q), lerp(0.32 * d, 0.008, q));
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = wdMesh(P, C, I); WD.geo.set(key, g); return g;
}
function wdSplintAdd(par, r, y, L) {   // two sticks cut from a branch, tied in three places
  const g = new THREE.Group(); for (const s of [-1, 1]) { part(g, CYL(0.011, 0.013, L, 7), MAT.wood, s * (r + 0.014), y, 0, 0, 0, s * 0.02); part(g, CYL(0.007, 0.009, L * 0.92, 6), MAT.wood, s * (r + 0.008), y - 0.01, 0.022); }
  for (const k of [-0.38, 0, 0.38]) { const o = new THREE.Mesh(wdBand(r + 0.018, r + 0.012, 0.035, 1, -10), WD_CLOTH); o.position.y = y + k * L; g.add(o); } par.add(g); return g;
}
function wdShow(u, w) {
  if (w.o) { w.o.parent && w.o.parent.remove(w.o); w.o = null; } if (u.isPlayer || !w.S) return;
  const [b, , , rx, rz] = w.S; let o;
  if (w.st === 'open') { o = new THREE.Mesh(wdHole(w.frag ? 1 : 0, wdLimb(w.part) ? 0.062 : w.part === 'head' ? 0.105 : 0.18, w.id % 5), WD_MAT); o.position.set(w.x, w.y, w.z).addScaledVector(V3(w.nx, 0, w.nz), w.part === 'chest' || w.part === 'belly' ? 0.024 : 0.004); o.rotation.y = Math.atan2(w.nx, w.nz); o.scale.setScalar((w.part === 'head' ? 0.62 : wdLimb(w.part) ? 0.95 : 1.15) * (w.big ? 1.35 : 1)); }
  else { const a = Math.atan2(w.nz, w.nx), hd = w.part === 'head', T = w.part === 'chest' || w.part === 'belly', q = Math.round(a / 0.785) * 0.785;
    o = new THREE.Mesh(wdBand(rx * (hd ? 1.1 : T ? 1.13 : 1.03), rz * (hd ? 1.12 : T ? 1.14 : 1.03), hd ? 0.055 : T ? 0.13 : 0.1, hd ? 2 : 3, q), WD_CLOTH); o.position.y = hd ? 0.05 : clamp(w.y, w.S[1] + 0.06, w.S[2] - 0.05); if (hd) o.rotation.x = 0.12; }
  o.castShadow = true; b.add(o); w.o = o; WD.L.push({ u, w, o }); if (WD.L.length > WD.max) { const q = WD.L.shift(); q.o.parent && q.o.parent.remove(q.o); }
}
let wdId = 0;
function wdAdd(u, q, k) {
  const L = u.wd || (u.wd = []); if (L.length >= 9) { const i = L.findIndex(w => w.st !== 'open'); if (i < 0) return null; wdOff(L[i]); L.splice(i, 1); }
  const w = Object.assign({ id: ++wdId, st: 'open', frag: !!k.frag, big: !!k.big, t: WD.t }, q); w.bleed = (w.part === 'chest' ? 1.1 : w.part === 'head' || w.part === 'belly' ? 0.9 : 0.6) * (w.frag ? 0.6 : 1) * (w.big ? 1.6 : 1);
  if (wdLimb(w.part) && Math.random() < (w.big ? 0.9 : w.frag ? 0.13 : 0.33)) wdBreak(u, w.part, w.low, w.S); L.push(w); wdShow(u, w); if (u.isPlayer) WD.rev++; return w;
}
const wdOff = w => { if (w.o && w.o.parent) w.o.parent.remove(w.o); w.o = null; };
function wdBreak(u, part, low, S) { const B = u.wdB || (u.wdB = {}); if (B[part] && B[part].st === 'open') return; if (B[part]) wdOff(B[part]); B[part] = { st: 'open', low, S }; if (u.isPlayer) { WD.rev++; SND.crack(camera.position); } }
function wdClear(u) { for (const w of u.wd || []) wdOff(w); for (const k in u.wdB || {}) wdOff(u.wdB[k]); u.wd = []; u.wdB = {}; u.kon = 0; if (u.isPlayer) WD.rev++; }
// what the wounds do: legs 0…1 limp, 2 crawl; arms 0.5 dressed, 1 hit, 2 broken
function wdFx(u) {
  const F = { leg: 0, armL: 0, armR: 0, head: 0, bleed: 0, open: 0 }; for (const w of u.wd || []) { const v = w.st === 'open' ? 1 : 0.4; if (w.part[0] === 'l') F.leg = Math.max(F.leg, v); else if (w.part[0] === 'a') F[w.part] = Math.max(F[w.part], v); else if (w.part === 'head') F.head = Math.max(F.head, v); if (w.st === 'open') { F.bleed += w.bleed; F.open++; } }
  for (const p in u.wdB || {}) { const v = u.wdB[p].st === 'open' ? 2 : 0.7, k = p[0] === 'l' ? 'leg' : p; F[k] = Math.max(F[k], v); } F.bleed = Math.min(3, F.bleed); return F;
}

// ---- who is hit, by what, where ----
const _wdBul = bulletHit; bulletHit = function (b, r, pr, end, D) { WD.h = r && !pr && r.type === 'unit' && r.u.kind === 'man' ? { u: r.u, at: end, dir: D, head: r.part === 'head', big: b.C.kind === 'hmg' } : null; try { return _wdBul(b, r, pr, end, D); } finally { WD.h = null; } };
function wdAim(u, dir) {   // a splinter: any place on the side turned to the blast
  const top = u.prone ? 0.42 : u.crouch ? 1.15 : 1.72, l = Math.hypot(dir.x, dir.z) || 1, s = rand(-0.3, 0.3); return V3(u.pos.x - dir.z / l * s, u.pos.y + rand(0.12, top), u.pos.z + dir.x / l * s);
}
const _wdDmg = damage;
damage = function (u, amount, kind, from, part = 'body', dir = null) {
  if (!wdMan(u) || !u.alive || u.inVeh || u.god || MP.applying) { WD.h = null; return _wdDmg(u, amount, kind, from, part, dir); }
  const h = WD.h && WD.h.u === u ? WD.h : null, hp = u.hp, ghost = u.mirror || u.remote, boom = !h && dir && (kind === 'blast' || kind === 'heat' || kind === 'mine'); WD.h = null; let q = null;
  if (h) { q = wdFind(u, h.at, h.dir, h.frag ? undefined : h.head || part === 'head'); if (q && wdLimb(q.part)) amount *= 0.7; }
  u.wdHit = amount; const r = _wdDmg(u, amount, kind, from, part, dir); if (!ghost && u.hp >= hp && u.alive) return r;
  if (q) wdAdd(u, q, h);
  else if (boom && amount > 9) for (let i = Math.min(4, 1 + Math.floor(amount / 28)); i > 0; i--) { const p = wdFind(u, wdAim(u, dir), dir); if (p) wdAdd(u, p, { frag: 1 }); }
  if (!ghost && u.alive && kind === 'blast') {
    if (!dir && !from && u.isPlayer && PL.vy < -11) for (const p of amount > 45 ? ['legL', 'legR'] : [pick(['legL', 'legR'])]) wdBreak(u, p, 1);   // a bad fall
    else if (boom && amount > 24) { u.kon = Math.min(1, Math.max(u.kon || 0, amount / 90)); if (u.isPlayer) { WD.rev++; HUD.msg(Lx({ ru: 'Контузия', uk: 'Контузія', en: 'Concussion' })); } }
  }
  return r;
};
const _wdKill = kill; kill = function (u, from, kind) { const was = u.alive; if (was && wdMan(u)) { u.wdDead = WD.t; u.wdOver = (u.wdHit || 0) > 230 || !!u.inVeh || kind === 'fire'; } return _wdKill(u, from, kind); };

// ---- splinters: a shell throws them several times farther than its blast reaches ----
const _wdBlast = blast;
blast = function (p, size, radius, dmg, from, kind = 'blast') {
  const c = V3().copy(p), r = _wdBlast(p, size, radius, dmg, from, kind); if (kind !== 'blast' || dmg < 60 || radius > 90 || size > 14) return r;
  const N = clamp(dmg * 3.2, 200, 1900), R = Math.min(60, radius * 2.6), o = V3(c.x, c.y + 0.5, c.z), cd = camera.position.distanceTo(c);
  for (const u of [...UNITS]) {
    if (!wdMan(u) || !u.alive || u.inVeh) continue; const e = unitCenter(u, V3()), d = e.distanceTo(o); if (d > R || d < 1.5) continue;
    const A = u.prone ? 0.14 : u.crouch ? 0.34 : 0.6; let n = N * A / (12.57 * d * d); n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); if (!n || !losClear(o, e) || knSafe(u.pos)) continue; const dir = e.sub(o).normalize();
    for (let i = Math.min(3, n); i > 0 && u.alive; i--) { WD.h = { u, at: wdAim(u, dir), dir, frag: 1 }; damage(u, rand(7, 20), 'bullet', from, 'body', dir); WD.h = null; }
    if (u.isPlayer) SND.crack(camera.position);
  }
  if (cd < 140) for (let i = cd < 60 ? 16 : 7; i > 0; i--) {   // hot steel flies apart, dust jumps where it strikes
    const a = rand(0, 6.283), e = rand(-0.05, 0.75), v = rand(38, 85), x = Math.cos(a) * Math.cos(e), z = Math.sin(a) * Math.cos(e), y = Math.sin(e); FIRE.add(o.x + x, o.y + y, o.z + z, x * v, y * v, z * v, rand(0.12, 0.34), 0.11, 0.03, 0xffe0a0, 0xff6a18, 1, 0, 1.2, 9.8);
    if (i % 2) { const d = rand(3, R * 0.6), X = c.x + x * d, Z = c.z + z * d, Y = heightAt(X, Z); for (let k = 0; k < 2; k++) SMOKE.add(X, Y + 0.05, Z, rand(-0.5, 0.5), rand(1.2, 3), rand(-0.5, 0.5), rand(0.4, 0.9), 0.1, 0.7, 0xa08a6a, 0xbfae92, 0.7, 0, 2, 3); }
  }
  return r;
};

// ---- treatment ----
function wdNeed(u) {   // what this man needs first
  if (!u.alive) return !u.wdOver && WD.t - (u.wdDead ?? -99) < WD.back ? 'adr' : null; let b = null; for (const w of u.wd || []) if (w.st === 'open' && (!b || w.bleed > b.bleed)) b = w;
  if (b) return 'band'; for (const p in u.wdB || {}) if (u.wdB[p].st === 'open') return 'splint'; return (u.kon || 0) > 0.15 ? 'kon' : null;
}
function wdApply(u, what) {
  if (what === 'adr') return wdRaise(u); if (!u.alive) return;
  if (what === 'band') { let b = null; for (const w of u.wd || []) if (w.st === 'open' && (!b || w.bleed > b.bleed)) b = w; if (b) { b.st = 'dressed'; wdShow(u, b); } u.hp = Math.min(u.maxHp || 100, u.hp + 12); }
  else if (what === 'splint') { for (const p in u.wdB || {}) { const B = u.wdB[p]; if (B.st !== 'open') continue; B.st = 'splint'; if (B.S && !u.isPlayer) { const y = B.S[5][0] === 'l' ? -0.2 : B.low ? -0.12 : -0.15; B.o = wdSplintAdd(B.S[0], B.S[3], y, B.S[5][0] === 'l' ? 0.36 : 0.24); } break; } }
  else if (what === 'kon') u.kon = 0; if (u.isPlayer) WD.rev++;
}
function wdDress(u) { for (const w of u.wd || []) if (w.st === 'open') { w.st = 'dressed'; wdShow(u, w); } if (u.wdB) for (const p in u.wdB) wdApply(u, 'splint'); }
const wdOpen = u => !!u.wd && u.wd.some(w => w.st === 'open');
function wdRaise(u) {
  if (u.alive || !UNITS.includes(u)) return; if (u.isPlayer && GAME.state !== 'play') return;
  u.alive = true; u.hp = 35; u.deadT = 0; u.hitT = 0; u.wdHit = 0; for (const w of u.wd || []) if (w.st === 'open') { w.st = 'dressed'; wdShow(u, w); }
  if (u.net) u.net.fl |= 1; if (u.ai) { u.ai.target = null; u.ai.react = 2; if (u.squad && u.squad.men && !u.squad.men.includes(u)) u.squad.men.push(u); }
  if (!MP.client && MISSION && MISSION.tickets && MISSION.tickets[u.side] !== undefined) MISSION.tickets[u.side]++;
  if (u.isPlayer) { if (MISSION) MISSION.respawnT = 0; PL.proneT = true; PL.vy = 0; PL.onGround = true; u.vel.set(0, 0, 0); camera.rotation.z = 0; VIEW.root.visible = true; WD.rev++; HUD.msg(Lx({ ru: 'Тебя подняли: адреналин', uk: 'Тебе підняли: адреналін', en: 'Adrenaline: you are back' })); SND.hurt(); }
  if (netLive() && !u.mirror && !u.remote) NET.ev.push(['wa', u.id]);
}
function wdGive(u, what) {   // to a comrade: whoever owns him applies it
  if (!netLive() || !(u.mirror || u.remote)) return wdApply(u, what);
  if (MP.client) NET.ev.push(['wv', u.hid, what]); else { const c = NET.conns.find(q => q.peer === u.owner); if (c) NET.direct.push([c, ['wv', u.lid, what]]); }
  if (what !== 'adr') wdApply(u, what);
}
const _wdEv = netEvents;
netEvents = function (list, c) {
  _wdEv(list, c); if (!NET.ready || !MISSION || !Array.isArray(list)) return;
  for (const e of list) if (Array.isArray(e)) {
    if (e[0] === 'wa') { const u = netFrom(e[1], c); if (u && wdMan(u) && u !== PL.body) { wdRaise(u); if (c) NET.rel.push([c, ['wa', u.id]]); } }
    else if (e[0] === 'wv' && WD_ITEM[e[2]]) { const u = c ? netUnit(e[1]) : PL.body; if (!wdMan(u)) continue; if (e[2] === 'adr' && !u.remote && wdNeed(u) !== 'adr') continue; if (u.remote) { const o = NET.conns.find(q => q.peer === u.owner); if (o) NET.direct.push([o, ['wv', u.lid, e[2]]]); } else wdApply(u, e[2]); }
  }
};
function wdPatient() {   // a comrade right in front of you who needs help
  const B = PL.body; if (!B || !B.alive || PL.veh || PL.ride) return null; let b = null, bd = 2.6; const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw);
  for (const u of UNITS) { if (!wdFriend(u)) continue; const x = u.pos.x - B.pos.x, z = u.pos.z - B.pos.z, d = Math.hypot(x, z); if (d > bd || Math.abs(u.pos.y - B.pos.y) > 1.6 || d > 0.8 && (x * fx + z * fz) / d < 0.6) continue; const n = wdNeed(u); if (n && PL[WD_ITEM[n]] > 0) { b = u; bd = d; } } return b;
}
const WD_ASK = { band: { ru: 'перевязать', uk: 'перев’язати', en: 'bandage' }, splint: { ru: 'наложить шину', uk: 'накласти шину', en: 'splint' }, kon: { ru: 'снять контузию', uk: 'зняти контузію', en: 'treat the concussion' }, adr: { ru: 'адреналин: поднять бойца', uk: 'адреналін: підняти бійця', en: 'adrenaline: bring him back' } };
function wdHint() { if (WD.pat) return null; const n = PL.body && wdNeed(PL.body); return n && PL[WD_ITEM[n]] > 0 ? Lx(WD_ASK[n]) + ' (' + PL[WD_ITEM[n]] + ')' : null; }
function wdHeal() {   // H
  if (PL.bandT > 0) return; if (PL.swim) return HUD.msg(Lx({ ru: 'В воде не перевяжешься', uk: 'У воді не перев’яжешся', en: 'Not in the water' })); const u = wdPatient() || PL.body, n = wdNeed(u);
  if (!n) return HUD.msg(PL.body.hp < (PL.body.maxHp || 100) ? Lx({ ru: 'Раны перевязаны, силы вернутся сами', uk: 'Рани перев’язані, сили повернуться самі', en: 'The wounds are dressed, your strength will come back' }) : Lx({ ru: 'Ты цел', uk: 'Ти цілий', en: 'You are not hurt' }));
  if (!(PL[WD_ITEM[n]] > 0)) return HUD.msg(n === 'kon' ? Lx({ ru: 'Набор от контузии есть у медика. Пройдёт и само', uk: 'Набір від контузії є в медика. Мине й само', en: 'Only the medic has a concussion kit. It will pass' }) : n === 'splint' ? Lx({ ru: 'Шин нет: нужен медик, медкровать или машина с патронами', uk: 'Шин немає: потрібен медик, медліжко або машина з набоями', en: 'No splints: find a medic, a field bed or an ammunition truck' }) : Lx({ ru: 'Бинтов нет: нужен медик, медкровать или машина с патронами', uk: 'Бинтів немає: потрібен медик, медліжко або машина з набоями', en: 'No bandages: find a medic, a field bed or an ammunition truck' }));
  const T = WD_TIME[n] * (wdFx(PL.body).armL >= 1 ? 1.5 : 1) * (PL.medic ? 0.75 : 1), b = n === 'band' ? (u.wd || []).filter(w => w.st === 'open').sort((a, c) => c.bleed - a.bleed)[0] : null; PL.bandT = T; PL.act = { u, n, T, part: b ? b.part : Object.keys(u.wdB || {}).find(p => u.wdB[p].st === 'open') || '', frag: b && b.frag }; PL.reloadT = 0; SND.click();
  HUD.msg({ band: Lx({ ru: 'Накладываешь бинт…', uk: 'Накладаєш бинт…', en: 'Bandaging…' }), splint: Lx({ ru: 'Накладываешь шину…', uk: 'Накладаєш шину…', en: 'Splinting…' }), kon: Lx({ ru: 'Набор от контузии…', uk: 'Набір від контузії…', en: 'Treating the concussion…' }), adr: Lx({ ru: 'Колешь адреналин…', uk: 'Колеш адреналін…', en: 'Injecting adrenaline…' }) }[n]);
}
function wdHealDone() { const A = PL.act; PL.act = null; if (!A || !UNITS.includes(A.u) && A.u !== PL.body) return; if (A.n === 'adr' && A.u.alive || !(PL[WD_ITEM[A.n]] > 0)) return; PL[WD_ITEM[A.n]]--; if (A.u === PL.body) wdApply(A.u, A.n); else wdGive(A.u, A.n); SND.click(); HUD.msg(A.n === 'adr' ? Lx({ ru: 'Боец жив!', uk: 'Боєць живий!', en: 'He is alive!' }) : Lx({ ru: 'Готово', uk: 'Готово', en: 'Done' })); }
const wdKit = () => { const a = [[PL.bandage, { ru: 'бинты', uk: 'бинти', en: 'bandages' }], [PL.splints, { ru: 'шины', uk: 'шини', en: 'splints' }]]; if (PL.medic) a.push([PL.adr, { ru: 'адреналин', uk: 'адреналін', en: 'adrenaline' }], [PL.kon, { ru: 'контузия', uk: 'контузія', en: 'concussion' }], [PL.beds, { ru: 'кровать', uk: 'ліжко', en: 'bed' }]); return '✚ ' + a.map(([n, t]) => Lx(t) + ' ' + (n || 0)).join(' · '); };

// ---- in your hands: the limb, the gauze going round it, the splint, the syringe ----
function wdView() {
  const g = new THREE.Group(), sl = gnSleeve(PL.side, PL.camo ? camoMat(PL.camo) : null), sk = gnSkin(PL.side), limb = grp(g), wm = WD_MAT.clone(), wo = new THREE.Mesh(wdHole(0, 0.062, 1), wm), U = g.userData; U.limb = limb; wm.polygonOffset = false;
  { const G = CYL(0.044, 0.061, 1.3, 24, 34), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.sin(y * 95 + 1.7 * Math.sin(a)) + 0.03 * Math.sin(a * 3 + y * 40); if (Math.abs(y) < 0.64) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } G.computeVertexNormals(); part(limb, G, sl, 0, 0, 0); }
  wo.position.set(0, 0, 0.0595); limb.add(wo); U.wo = wo; limb.rotation.set(0, 0, 1.38); U.turn = []; for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(wdBand(0.0605, 0.0605, 0.041, 1, i > 1 && i < 4 ? 1.571 : -10), WD_CLOTH); o.position.y = -0.062 + i * 0.024; limb.add(o); U.turn.push(o); }
  U.sp = wdSplintAdd(limb, 0.056, 0, 0.42); U.sp.rotation.y = 1.571;
  const r = U.r = grp(g); U.roll = grp(r); { const G = CYL(0.026, 0.026, 0.05, 20); part(U.roll, G, new THREE.MeshStandardMaterial({ color: 0x9c967f, roughness: 0.95 }), 0, 0, 0, 0, 0, 0); part(U.roll, CYL(0.008, 0.008, 0.052, 10), smat(0x8a8470), 0, 0, 0); }
  U.syr = grp(r); part(U.syr, CYL(0.009, 0.009, 0.075, 14), new THREE.MeshStandardMaterial({ color: 0xd8e4e8, roughness: 0.15, transparent: true, opacity: 0.6 }), 0, 0, 0); part(U.syr, CYL(0.0065, 0.0065, 0.045, 10), smat(0xc9803a, 0.3), 0, -0.012, 0); part(U.syr, CYL(0.0012, 0.0012, 0.045, 5), M.silver, 0, -0.058, 0); U.pl = part(U.syr, CYL(0.003, 0.003, 0.05, 6), M.silver, 0, 0.055, 0); part(U.pl, CYL(0.011, 0.011, 0.004, 12), M.silver, 0, 0.025, 0);
  const h = grp(r); gnArms(h, [-0.004, 0.03, 0.085], null, sl, sk); h.scale.setScalar(0.9); h.rotation.set(0.45, 0.25, 0); h.position.set(0.012, 0.0, 0.005); bake(h); U.l = grp(g); gnArms(U.l, null, [-0.05, -0.035, 0.015, 0.075], sl, sk); bake(U.l); U.l.position.set(-0.11, -0.03, 0.02);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); return g;
}
function wdHands() {
  const A = PL.act, on = PL.bandT > 0 && A && !PL.veh; let g = VIEW.med; if (!on) { if (g) g.visible = false; return; }
  if (!g || g.parent !== VIEW.root) { g = VIEW.med = wdView(); VIEW.root.add(g); }
  PL.switchT = Math.max(PL.switchT || 0, 0.2); const U = g.userData, k = 1 - PL.bandT / A.T, up = Math.min(1, k * 7, (1 - k) * 9), band = A.n === 'band', spl = A.n === 'splint', a = k * 6 * 6.283; g.visible = true; VIEW.root.visible = true; g.position.set(0.02, -0.4 + 0.24 * up, -0.47);
  U.wo.visible = band && k < 0.56 || spl; U.turn.forEach((o, i) => o.visible = band && k > (i + 0.7) / 6.6); U.sp.visible = spl && k > 0.15; if (spl) U.sp.children.forEach((o, i) => { if (i > 3) o.visible = k > 0.3 + (i - 4) * 0.2; });
  U.roll.visible = band || spl; U.syr.visible = !band && !spl; U.l.visible = A.u !== PL.body || A.part !== 'armL';
  if (U.roll.visible) { const s = band ? (k * 6 - 2.5) * 0.024 : k * 0.3 - 0.13; U.r.position.set(-s, Math.sin(a) * 0.075, Math.cos(a) * 0.075 + 0.02); U.roll.rotation.set(0, 0, 1.38); } else { const q = smooth(0.15, 0.35, k) * (1 - smooth(0.85, 0.95, k)); U.r.position.set(0.02, 0.19 - q * 0.055, 0.02); U.pl.position.y = 0.055 - 0.028 * smooth(0.4, 0.8, k); }
}

// ---- the figure in place of the health bar ----
const wdEl = document.createElement('canvas'), WD_W = 104, WD_H = 206; wdEl.id = 'wound'; wdEl.width = WD_W * 2; wdEl.height = WD_H * 2; const wdTx = document.createElement('div'); wdTx.id = 'woundT';
{ const s = document.createElement('style'); s.textContent = `#hp>span:first-child,#hpBox{display:none}#wound{position:absolute;left:322px;bottom:16px;width:${WD_W}px;height:${WD_H}px;pointer-events:none}#woundT{position:absolute;left:432px;bottom:24px;font-size:13px;line-height:1.45;color:#e6dcc0;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap;background:rgba(12,10,7,.55);padding:3px 9px}#woundT:empty{padding:0}#woundT b{color:#ff6a55;font-weight:600}#woundT i{color:#ffcf6a;font-style:normal}#hud.fpv #wound,#hud.fpv #woundT{visibility:hidden}#wdEye{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse 55% 70% at 22% 4%,rgba(110,4,2,.82),rgba(110,4,2,.35) 45%,transparent 72%)}`; document.head.appendChild(s); }
const wdEye = document.createElement('div'); wdEye.id = 'wdEye'; $('hud').insertBefore(wdEye, $('hud').firstChild); $('hud').append(wdEl, wdTx);
// the limbs on the picture: from the joint to its end; you see the man from behind, so left is left
const WD_L = { armL: [[33, 54, 24, 86, 13], [24, 86, 20, 120, 11]], armR: [[71, 54, 80, 86, 13], [80, 86, 84, 120, 11]], legL: [[43, 112, 40, 152, 17], [40, 152, 39, 194, 13]], legR: [[61, 112, 64, 152, 17], [64, 152, 65, 194, 13]] };
function wdShape(x) {
  x.lineCap = x.lineJoin = 'round'; const E = (a, b, c, d) => { x.beginPath(); x.ellipse(a, b, c, d, 0, 0, 7); x.fill(); }; E(52, 22, 11, 14); x.beginPath(); x.ellipse(52, 18, 14, 13, 0, Math.PI, 0); x.fill(); x.fillRect(38, 17, 28, 4); x.fillRect(47, 32, 10, 12);
  x.beginPath(); x.moveTo(46, 40); x.quadraticCurveTo(31, 43, 29, 53); x.lineTo(34, 82); x.lineTo(34, 112); x.quadraticCurveTo(52, 124, 70, 112); x.lineTo(70, 82); x.lineTo(75, 53); x.quadraticCurveTo(73, 43, 58, 40); x.fill();
  for (const k in WD_L) for (const [a, b, c, d, w] of WD_L[k]) { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } for (const s of [-1, 1]) { x.lineWidth = 10; x.beginPath(); x.moveTo(52 + s * 13, 196); x.lineTo(52 + s * 18, 200); x.stroke(); E(52 + s * 32.5, 125, 5, 7); }
}
const wdCut = document.createElement('canvas'); wdCut.width = wdEl.width; wdCut.height = wdEl.height;
function wdAt(w) {   // the place of a wound on the picture
  const L = WD_L[w.part]; if (!L) return w.part === 'head' ? [52 + w.x / 0.102 * 9, 21 - w.y * 90] : [52 + w.x / 0.205 * 18, 112 - w.y / 0.6 * 68];
  const [a, b, c, d, r] = L[w.low || 0], k = clamp(-w.y / 0.45, 0, 1); return [lerp(a, c, k) + (w.x || 0) / 0.09 * r * 0.36, lerp(b, d, k)];
}
function wdDraw(B) {
  const x = wdEl.getContext('2d'), c = wdCut.getContext('2d'), hp = clamp(B.hp / (B.maxHp || 100), 0, 1), full = (f, col) => { c.setTransform(2, 0, 0, 2, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, WD_W, WD_H); c.fillStyle = c.strokeStyle = '#fff'; wdShape(c); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, WD_W, WD_H); c.globalCompositeOperation = 'source-over'; if (f) f(); };
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, wdEl.width, wdEl.height); full(null, 'rgba(10,9,6,.9)'); for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) x.drawImage(wdCut, a, b);
  full(null, '#453f33'); x.drawImage(wdCut, 0, 0); const g = c.createLinearGradient(0, 0, WD_W, 0); g.addColorStop(0, hp > 0.5 ? '#a59d7f' : hp > 0.25 ? '#b98a4a' : '#a8493a'); g.addColorStop(0.5, hp > 0.5 ? '#d6cdae' : hp > 0.25 ? '#dcae66' : '#cf6a55'); g.addColorStop(1, hp > 0.5 ? '#978f73' : hp > 0.25 ? '#a87c42' : '#983f32');
  full(() => { c.strokeStyle = 'rgba(40,34,22,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(34, 104); c.quadraticCurveTo(52, 112, 70, 104); c.moveTo(52, 46); c.lineTo(52, 104); c.moveTo(38, 48); c.lineTo(44, 100); c.moveTo(66, 48); c.lineTo(60, 100); c.moveTo(38, 21); c.lineTo(66, 21); c.stroke(); }, g);
  const y = 4 + (1 - hp) * 200; x.drawImage(wdCut, 0, y * 2, wdEl.width, wdEl.height - y * 2, 0, y * 2, wdEl.width, wdEl.height - y * 2); x.setTransform(2, 0, 0, 2, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round';
  const ln = (col, w, ...p) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  for (const w of B.wd || []) if (w.st !== 'open') {   // the dressing goes across the limb
    const [a, b] = wdAt(w), L = WD_L[w.part], s = L ? L[w.low || 0] : null, an = s ? Math.atan2(s[3] - s[1], s[2] - s[0]) + 1.571 : 0, r = s ? s[4] * 0.56 : w.part === 'head' ? 12 : 21, cx = s ? lerp(s[0], s[2], clamp(-w.y / 0.45, 0, 1)) : 52; x.save(); x.translate(cx, w.part === 'head' ? 13 : b); x.rotate(an); for (const o of [-3, 0, 3]) ln('#2b271d', 4.4, -r, o + 0.8, r, o - 0.4); for (const o of [-3, 0, 3]) ln(o ? '#e9e3cd' : '#fbf7e6', 2.9, -r, o + 0.8, r, o - 0.4); x.restore(); x.fillStyle = 'rgba(170,30,20,.75)'; x.beginPath(); x.arc(a, w.part === 'head' ? 13 : b, 2.6, 0, 7); x.fill();
  }
  for (const p in B.wdB || {}) { const q = B.wdB[p], [a, b, e, d, r] = WD_L[p][q.low || 0]; if (q.st === 'open') { const mx = (a + e) / 2, my = (b + d) / 2; for (const [col, w] of [['#7a0f08', 5], ['#fff6e0', 2.2]]) ln(col, w, mx - 8, my - 4, mx - 1, my + 3, mx + 1, my - 3, mx + 8, my + 4); } else { for (const s of [-1, 1]) ln('#5a3a1c', 3, a + s * r * 0.55, b + 5, e + s * r * 0.55, d - 5); for (const k of [0.2, 0.5, 0.8]) ln('#efe8d0', 2.6, lerp(a, e, k) - r * 0.6, lerp(b, d, k), lerp(a, e, k) + r * 0.6, lerp(b, d, k)); } }
  for (const w of B.wd || []) if (w.st === 'open') {   // the hole itself, and the blood running from it
    const [a, b] = wdAt(w), n = 9, R = w.big ? 5.4 : w.frag ? 4.4 : 4, dr = Math.min(20, 5 + (WD.t - w.t) * 0.9); ln('rgba(120,6,4,.95)', 2.2, a, b, a + 0.6, b + dr); ln('rgba(150,10,6,.9)', 1.3, a + 2, b, a + 2.2, b + dr * 0.6); x.save(); x.translate(a, b); x.rotate(w.frag ? wdRnd(w.id) * 3 : 0); x.fillStyle = '#c01c10'; x.beginPath(); for (let i = 0; i < n * 2; i++) { const e = i / n * 3.1416, r = R * (i % 2 ? 0.62 : 0.95 + 0.35 * wdRnd(w.id + i)); x.lineTo(Math.cos(e) * r * (w.frag ? 1.6 : 1), Math.sin(e) * r * (w.frag ? 0.7 : 1)); } x.closePath(); x.fill(); x.fillStyle = '#1d0302'; x.beginPath(); x.ellipse(0, 0, R * (w.frag ? 0.8 : 0.42), R * (w.frag ? 0.28 : 0.42), 0, 0, 7); x.fill(); if (w.frag) ln('#cfd4d6', 1.5, -1, -0.5, 2.6, -2.6); x.restore();
  }
}
function wdHud(B) {
  const k = B.alive ? 'block' : 'none'; if (wdEl.style.display !== k) wdEl.style.display = wdTx.style.display = k; if (!B.alive) return;
  const key = Math.round(B.hp) + '|' + WD.rev + '|' + (wdOpen(B) ? Math.floor(WD.t) % 40 : 0) + '|' + CFG.lang + Math.round((B.kon || 0) * 9); if (key === WD.key) return; WD.key = key; wdDraw(B);
  const out = [], F = wdFx(B); for (const p in B.wdB || {}) out.push(B.wdB[p].st === 'open' ? `<b>${Lx(WD_PART[p])}: ${Lx({ ru: 'перелом', uk: 'перелом', en: 'broken' })}</b>` : `${Lx(WD_PART[p])}: ${Lx({ ru: 'в шине', uk: 'у шині', en: 'splinted' })}`);
  const by = {}; for (const w of B.wd || []) if (w.st === 'open') { const q = by[w.part] || (by[w.part] = { n: 0, f: 0 }); q.n++; if (w.frag) q.f++; } for (const p in by) out.push(`<b>${Lx(WD_PART[p])}: ${by[p].f === by[p].n ? Lx({ ru: 'осколок', uk: 'осколок', en: 'splinter' }) : Lx({ ru: 'пуля', uk: 'куля', en: 'bullet' })}${by[p].n > 1 ? ' ×' + by[p].n : ''}</b>`);
  if ((B.kon || 0) > 0.15) out.push(`<i>${Lx({ ru: 'контузия', uk: 'контузія', en: 'concussion' })}</i>`); if (F.armR >= 1) out.push(`<i>${Lx({ ru: 'стрелять нельзя', uk: 'стріляти не можна', en: 'cannot shoot' })}</i>`); if (F.leg >= 2) out.push(`<i>${Lx({ ru: 'можно только ползти', uk: 'можна лише повзти', en: 'can only crawl' })}</i>`); if (F.open) out.push(`<i>${Lx({ ru: 'кровь идёт: H', uk: 'кров іде: H', en: 'bleeding: H' })}</i>`); wdTx.innerHTML = out.slice(-8).join('<br>');
}

// ---- the player: how he moves, shoots and bleeds ----
const _wdPlayer = updatePlayer;
updatePlayer = function (dt) {
  const B = PL.body; if (!B) return _wdPlayer(dt); const F = B.alive ? wdFx(B) : null, foot = F && !PL.veh && !PL.ride && !PL.chute, crawl = foot && F.leg >= 2 && !PL.swim && !PL.armor, l = MOUSE.l, keys = {}; let cut = false;
  if (foot) {
    if (crawl) PL.proneT = true; if (crawl || F.leg >= 0.7) for (const k of crawl ? ['ShiftLeft', 'ShiftRight', 'Space'] : ['ShiftLeft', 'ShiftRight']) if (KEY[k]) { keys[k] = 1; KEY[k] = false; }
    if (F.armR >= 1 && l && ['pri', 'rpg', 'stinger', 'atgm'].includes(PL.w) && !PL.callMap && !(typeof RC !== 'undefined' && RC.on)) { cut = true; MOUSE.l = false; if (!WD.lh) HUD.msg(F.armR >= 2 ? Lx({ ru: 'Правая рука перебита: нужна шина (H)', uk: 'Права рука перебита: потрібна шина (H)', en: 'Your right arm is broken: splint it (H)' }) : Lx({ ru: 'Правая рука ранена: сначала перевяжи (H)', uk: 'Права рука поранена: спершу перев’яжи (H)', en: 'Your right arm is hit: bandage it first (H)' })); }
    const f = crawl ? 0.75 : F.leg >= 1 ? 0.55 : F.leg >= 0.7 ? 0.7 : F.leg > 0 ? 0.88 : 1; if (f !== PL.wdK) { PL.spdK = (PL.spdK || 1) * f / (PL.wdK || 1); PL.wdK = f; }
  }
  WD.lh = l; const bob = PL.bob; _wdPlayer(dt); if (cut) MOUSE.l = l; for (const k in keys) KEY[k] = true; if (!F || !B.alive) { wdHands(); wdHud(B); wdEye.style.opacity = 0; return; }
  const kon = B.kon || 0, st = GAME.t || 0; if (foot) {
    if (F.armR > 0) PL.spread += (F.armR >= 0.7 ? 0.02 : 0.009) * Math.min(1, dt * 8); if (F.leg >= 0.7 && !crawl && PL.onGround) camera.position.y -= Math.max(0, Math.sin(PL.bob)) * 0.07 * Math.min(1, B.spd || 0);   // limping
    if (kon > 0.02) { PL.yaw += Math.sin(st * 1.3) * 0.13 * kon * dt; PL.pitch += Math.cos(st * 0.9) * 0.09 * kon * dt; camera.rotation.z += Math.sin(st * 1.1) * 0.05 * kon; PL.deaf = Math.max(PL.deaf, kon * 1.3); PL.supp = Math.max(PL.supp, kon * 0.6); }
  }
  if (kon) B.kon = Math.max(0, kon - dt / 70); wdEye.style.opacity = F.head >= 1 ? 1 : 0;
  if (GAME.state === 'play' || MP.on) {
    if (F.bleed && !PL.veh && !PL.ride) { B.hp -= F.bleed * 0.42 * (PL.bandT > 0 ? 0.4 : 1) * dt; if (Math.random() < dt * F.bleed && camera.position.distanceTo(B.pos) < 3) SMOKE.add(B.pos.x + rand(-0.2, 0.2), B.pos.y + 0.5, B.pos.z + rand(-0.2, 0.2), 0, -0.5, 0, 0.5, 0.03, 0.05, 0x6a0d0a, 0x4a0a08, 0.9, 0, 0, 9); if (B.hp <= 0) kill(B, B.lastHit || null, 'bullet'); }
    else if (!F.open && B.hp < (B.maxHp || 100) && PL.hunger > 0) B.hp = Math.min(B.maxHp || 100, B.hp + (B.wd && B.wd.length ? 0.45 : 0.8) * dt);
  }
  if (B.wd && B.hp >= (B.maxHp || 100) - 0.5 && !F.open && B.wd.length && WD.t - Math.max(...B.wd.map(w => w.t)) > 60) { B.wd.shift(); WD.rev++; }   // an old wound closes
  if (PL.act && PL.bandT > 0 && PL.act.u !== B && PL.act.u.pos.distanceTo(B.pos) > 3.4) { PL.bandT = 0; PL.act = null; }
  wdHands(); wdHud(B);
};
const _wdRel = reload; reload = function () { const a = PL.reloadT; _wdRel(); if (PL.reloadT > a && PL.body) { const v = wdFx(PL.body).armL; if (v) PL.reloadT *= v >= 2 ? 2.8 : v >= 1 ? 2.2 : 1.35; } };
const _wdKey = playerKey;
playerKey = function (code) {
  const B = PL.body; if (GAME.state === 'play' && B && B.alive && !PL.veh && !PL.ride) { if (code === 'KeyG' && wdFx(B).armR >= 1) return HUD.msg(Lx({ ru: 'Правая рука не слушается', uk: 'Права рука не слухається', en: 'Your right arm does not obey' })); if (code === 'KeyR' && PL.w === 'pri' && PL.bandT > 0) return; }
  const m = DIG.mode; _wdKey(code); if (DIG.mode === 'med' && m !== 'med' && !(PL.beds > 0)) { DIG.mode = DIG_MODES[(DIG_MODES.indexOf('med') + 1) % DIG_MODES.length]; HUD.msg(tr('dm_' + DIG.mode)); }
};
const _wdPrompt = supPrompt;
supPrompt = function (p) {
  const u = WD.pat = PL.veh || PL.bandT > 0 ? null : wdPatient(); if (!u) return _wdPrompt(p); const n = wdNeed(u); if (!n) return _wdPrompt(p); return 'H — ' + Lx(WD_ASK[n]) + (n === 'adr' ? ' (' + Math.max(0, Math.ceil(WD.back - (WD.t - u.wdDead))) + ' ' + tr('u_s') + ')' : '') + (p ? ' · ' + p : '');
};

// ---- the medic: a character for both sides, or the medic's bag as the second weapon ----
const WD_D = { ru: 'Набор медика: 10 бинтов, 4 шины, адреналин, наборы от контузии и медкровать, которую вкапывают в землю.', uk: 'Набір медика: 10 бинтів, 4 шини, адреналін, набори від контузії й медліжко, яке вкопують у землю.', en: 'The medic’s bag: 10 bandages, 4 splints, adrenaline, concussion kits and a field bed dug into the ground.' };
CHARS.sov.splice(1, 0, { id: 'medic', name: { ru: 'Санинструктор', uk: 'Санінструктор', en: 'Medic' }, desc: WD_D, hp: 100, spd: 1.05, gren: 2, band: 10, hat: 'helmet', pri: 'aks74u', sec: 'medkit' });
CHARS.muj.splice(1, 0, { id: 'medic', name: { ru: 'Санитар', uk: 'Санітар', en: 'Medic' }, desc: WD_D, hp: 100, spd: 1.05, gren: 2, band: 10, hat: 'pakol', pri: 'car15', sec: 'medkit' }); SEC_CHOICE.splice(SEC_CHOICE.indexOf('none'), 0, 'medkit');
Object.assign(STR.ru, { sec_medkit: 'Набор медика', dm_med: 'медкровать', digMed: 'Вкапываешь медкровать…', digMedOk: 'Медкровать готова: ляг или стой рядом, раны затянутся' }); Object.assign(STR.uk, { sec_medkit: 'Набір медика', dm_med: 'медліжко', digMed: 'Вкопуєш медліжко…', digMedOk: 'Медліжко готове: ляж або стій поруч, рани затягнуться' }); Object.assign(STR.en, { sec_medkit: 'Medic’s bag', dm_med: 'field bed', digMed: 'Digging the field bed in…', digMedOk: 'The field bed is ready: lie down or stay by it and wounds will close' });
const _wdLoad = giveLoadout; giveLoadout = function (L) { _wdLoad(L); PL.medic = L.sec === 'medkit' || L.char === 'medic'; PL.kit0 = PL.medic ? WD_MED : WD_KIT; };
const _wdSpawn = spawnPlayer; spawnPlayer = function (...a) { const r = _wdSpawn(...a); Object.assign(PL, PL.kit0 || WD_KIT); PL.wdK = 1; PL.act = null; PL.bandT = 0; WD.help = null; if (PL.body) wdClear(PL.body); if (DIG.mode === 'med') DIG.mode = 'trench'; return r; };

// ---- the field bed: a niche in the ground, a stretcher in it, a bag and a flag with the cross (type 19) ----
DIG_MODES.push('med'); DIG_NEED.med = 7; DIG_TYPE.med = 19;
let wdCross = null; const wdCrossMat = () => wdCross || (wdCross = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: canvasTex(128, 128, c => { c.fillStyle = '#d9d3c0'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(90,80,60,.16)'; for (let i = 0; i < 60; i++) c.fillRect(wdRnd(i) * 128, wdRnd(i + 99) * 128, 14, 5); c.fillStyle = '#a81c14'; c.fillRect(50, 20, 28, 88); c.fillRect(20, 50, 88, 28); }) }));
const _wdDig = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type !== 19) return _wdDig(type, x, y, z, yaw, remote); if (remote && DIG.list.some(D => D.k6 === 19 && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;
  x = +x.toFixed(4); z = +z.toFixed(4); yaw = +yaw.toFixed(4); if (!remote && netLive()) NET.ev.push(['dg', 19, x, 0, z, yaw]); if (DIG.list.length >= DIG.max) { digRemove(DIG.list.shift()); hashBuildings(); }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), d = 0.5, D = { type: 19, k6: 19, yy: 0, x, z, yaw, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null }, p = { cx: x, cz: z, ax: rx, az: rz, hl: 1.2, hw: 0.55, d0: d, d1: d, D }; D.pits.push(p); PIT.list.push(p);
  const G = groundH(x, z), b = new THREE.Group(), cv = smat(0x6d6a48), wh = new THREE.MeshStandardMaterial({ color: 0x8f8976, roughness: 0.95 }), y0 = -d; b.position.set(x, G, z); b.rotation.y = yaw;
  for (const s of [-1, 1]) { const o = part(b, CYL(0.022, 0.022, 2.24, 9), MAT.wood, 0, y0 + 0.27, s * 0.3, 0, 0, Math.PI / 2); o.castShadow = true; for (const e of [-0.8, 0.8]) part(b, CYL(0.016, 0.016, 0.27, 7), MAT.wood, e, y0 + 0.13, s * 0.3); }
  { const g = new THREE.PlaneGeometry(1.9, 0.6, 24, 10), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getY(i); q.setZ(i, -0.05 * (1 - (v / 0.3) ** 2) + 0.006 * Math.sin(u * 23 + v * 9)); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); const c = cv.clone(); c.side = THREE.DoubleSide; part(b, g, c, 0, y0 + 0.285, 0); }
  { const g = new THREE.SphereGeometry(1, 16, 10); g.scale(0.17, 0.055, 0.24); part(b, g, wh, -0.74, y0 + 0.3, 0); const f = new THREE.PlaneGeometry(1.05, 0.66, 20, 12), q = f.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.035 + 0.014 * Math.sin(q.getX(i) * 15 + q.getY(i) * 11) - 0.1 * smooth(0.27, 0.34, Math.abs(q.getY(i)))); f.rotateX(-Math.PI / 2); f.computeVertexNormals(); const c = smat(0x4c5236, 0.97).clone(); c.side = THREE.DoubleSide; part(b, f, c, 0.42, y0 + 0.27, 0); }
  const gy = (u, v) => groundH(x + rx * u - fx * v, z + rz * u - fz * v) - G, h = gy(-1.05, -0.95); part(b, CYL(0.018, 0.022, 1.9, 8), MAT.wood, -1.35, gy(-1.35, -0.85) + 0.9, -0.85); { const g = new THREE.PlaneGeometry(0.56, 0.42, 12, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.035 * Math.sin(q.getX(i) * 9)); g.computeVertexNormals(); part(b, g, wdCrossMat(), -1.06, gy(-1.35, -0.85) + 1.6, -0.85); }
  part(b, BOX(0.42, 0.26, 0.24), smat(0x4e5534), -0.85, h + 0.12, -0.86); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), wdCrossMat()); o.position.set(-0.85, h + 0.13, -0.86 + s * 0.122); if (s < 0) o.rotation.y = Math.PI; b.add(o); } part(b, CYL(0.03, 0.03, 0.05, 14), wh, -0.5, h + 0.025, -0.82); part(b, CYL(0.028, 0.028, 0.11, 12), M.glass, -0.42, h + 0.055, -0.92);
  b.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); D.g.add(b);
  { const mx = x + fx * 1.25, mz = z + fz * 1.25; if (!PIT.list.some(q => q.D !== D && pitIn(q, mx, mz))) { const g = groundH(mx, mz); digWall(D, mx, mz, rx, rz, 2.3, 0.55, g - 0.25, g + 0.34, MAT.earth); } }   // the spoil towards the enemy
  scene.add(D.g); DIG.list.push(D); WD.beds.push(D); pitHash(); for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 16) pitMesh(E); PIT.upT = 0; if (!remote && PL.w === 'shovel' && DIG.mode === 'med') { PL.beds = Math.max(0, (PL.beds || 0) - 1); if (!PL.beds) DIG.mode = 'trench'; } return D;
};
const _wdGone = digRemove; digRemove = function (D) { _wdGone(D); WD.beds = WD.beds.filter(q => q !== D); };
function wdBeds() {   // twice a second: whoever is by a bed gets better
  for (const D of WD.beds) for (const u of UNITS) {
    if (!wdMan(u) || !u.alive || u.inVeh || u.mirror || u.remote || Math.hypot(u.pos.x - D.x, u.pos.z - D.z) > 2.2 || Math.abs(u.pos.y - groundH(D.x, D.z)) > 1.5) continue; const t = u.bedT = (u.bedT || 0) + 0.5; u.hp = Math.min(u.maxHp || 100, u.hp + 2.5); if (u.kon) u.kon = Math.max(0, u.kon - 0.06);
    if (t % 3 !== 0) continue; const n = wdNeed(u); if (n) wdApply(u, n); else { const k = Object.keys(u.wdB || {})[0]; if (k) { if (t % 9 === 0) { wdOff(u.wdB[k]); delete u.wdB[k]; } } else if (u.wd && u.wd.length) wdOff(u.wd.shift()); } if (u.isPlayer) WD.rev++;
  }
}

// ---- the other men: they limp, hold their fire, dress their wounds; one in nine is a medic ----
const _wdWalk = walkTo; walkTo = function (u, x, z, v, dt) { if (u.wd && (u.wd.length || u.wdB)) { const l = u.wdLeg || 0; if (l) v *= l >= 2 ? 0.28 : l >= 1 ? 0.6 : 0.88; } return _wdWalk(u, x, z, v, dt); };
function wdMedMark(u) { const m = u.m; if (!m.arms || !m.torso) return; const o = new THREE.Mesh(wdBand(0.063, 0.066, 0.075, 2, -10), WD_CLOTH); o.position.y = -0.13; m.arms[0].sh.add(o); for (const [a, y, z, r, s, p] of [[-0.071, -0.13, 0, -1.571, 0.06, m.arms[0].sh], [-0.235, 0.02, 0.05, -1.571, 0.11, m.torso]]) { if (p === m.torso) part(p, BOX(0.09, 0.17, 0.19), smat(0x5a5a3a), -0.19, 0.02, 0.05); const c = new THREE.Mesh(new THREE.PlaneGeometry(s, s), wdCrossMat()); c.position.set(a, y, z); c.rotation.y = r; p.add(c); } }
const wdBot = u => wdMan(u) && u.alive && u.ai && !u.isPlayer && !u.remote && !u.mirror && !u.inVeh && !u.chute && !u.passenger;
const _wdUnit = updateMan;
updateMan = function (u, dt) {
  if (u.medic === undefined && u.m && !u.isPlayer) { u.medic = (u.hid || u.id) % 9 === 4 && ['ak', 'svd', 'pkm'].includes(u.weapon); if (u.medic) { wdMedMark(u); u.adr = 3; } }
  const J = u.mjob; if (!J) return _wdUnit(u, dt); const p = J.u, gone = !wdBot(u) || u.kb || !UNITS.includes(p) || (J.adr ? p.alive || WD.t - p.wdDead > WD.back + (J.T > 0 ? 4 : 0) : !p.alive || !wdNeed(p)) || (J.t += dt) > 20 || u.hitT < 0.5 && !J.T;
  if (gone) { u.mjob = null; p.wdBy = null; return _wdUnit(u, dt); }
  u.hitT = (u.hitT ?? 99) + dt; const d = Math.hypot(p.pos.x - u.pos.x, p.pos.z - u.pos.z);
  if (d > 1.35) { walkTo(u, p.pos.x, p.pos.z, 4.6, dt); u.crouch = false; u.yaw = angLerp(u.yaw, u.moveYaw || 0, Math.min(1, dt * 8)); } else { u.spd = 0; u.crouch = true; u.yaw = angLerp(u.yaw, Math.atan2(-(p.pos.x - u.pos.x), -(p.pos.z - u.pos.z)), Math.min(1, dt * 8)); if ((J.T += dt) > 2.6) { u.mjob = null; p.wdBy = null; if (J.adr) { u.adr--; wdRaise(p); } else { wdDress(p); p.hp = Math.max(p.hp, 60); if (p.isPlayer) { WD.rev++; HUD.msg(Lx({ ru: 'Медик тебя перевязал', uk: 'Медик тебе перев’язав', en: 'The medic has dressed your wounds' })); } } } }
  u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; u.root.visible = true; if (camera.position.distanceToSquared(u.pos) < 4e4) { animSoldier(u.m, dt, u.spd, u.crouch, -0.5, false, false); if (J.T > 0 && u.m.arms) { const b = Math.sin(J.T * 9) * 0.25; u.m.arms[0].sh.rotation.set(0.7 + b, 0, 0.2); u.m.arms[1].sh.rotation.set(0.7 - b, 0, -0.2); u.m.arms.forEach(a => a.el.rotation.set(0.7, 0, 0)); } }
};
function wdMedics() {
  const need = []; for (const u of UNITS) if (wdMan(u) && !u.mirror && !u.remote && !u.wdBy && !u.inVeh && (u.side === 'sov' || u.side === 'muj')) { if (!u.alive ? wdNeed(u) === 'adr' && WD.t - u.wdDead < 11 && heightAt(u.pos.x, u.pos.z) > waterAt(u.pos.x, u.pos.z) - 0.4 : u.isPlayer && !PL.veh && wdOpen(u) || u.hp < 45 && wdOpen(u)) need.push(u); } if (!need.length) return;
  for (const m of UNITS) {
    if (!m.medic || m.mjob || !wdBot(m) || m.kb || m.swim || m.hp < 30) continue; let b = null, bd = 38; for (const p of need) { if (p === m || p.side !== m.side || p.wdBy || !p.alive && !(m.adr > 0)) continue; const d = m.pos.distanceTo(p.pos) * (p.isPlayer ? 0.4 : 1); if (d < bd && (m.ai.target && !p.isPlayer ? d < 12 : true)) { b = p; bd = d; } }
    if (b) { b.wdBy = m; m.mjob = { u: b, adr: !b.alive, t: 0, T: 0 }; if (b.isPlayer && WD.t > WD.say) { WD.say = WD.t + 25; HUD.radio(Lx({ ru: 'Медик: держись, бегу к тебе!', uk: 'Медик: тримайся, біжу до тебе!', en: 'Medic: hold on, I am coming!' })); } }
  }
}
const _wdUnits = updateUnits;
updateUnits = function (dt) {
  WD.t += dt; _wdUnits(dt);
  if ((WD.tick -= dt) <= 0) { WD.tick = 0.5; if (WD.beds.length) wdBeds(); if (!MP.client) wdMedics();
    for (const u of UNITS) if (u.wd && u.wd.length && !u.isPlayer && u.alive) { if (u.mirror || u.remote) { if (wdOpen(u) && WD.t - u.wd[u.wd.length - 1].t > 12) wdDress(u); continue; } const F = wdFx(u); u.wdLeg = F.leg; if (F.armR >= 1 && u.ai) u.ai.cool = Math.max(u.ai.cool || 0, 0.7); if (F.bleed && u.hp > 12) u.hp = Math.max(12, u.hp - F.bleed * 0.12); } }
  if ((WD.cul -= dt) <= 0) { WD.cul = 0.4; const c = camera.position; let n = 0; for (const q of WD.L) if (q.w.o === q.o && UNITS.includes(q.u)) { q.o.visible = c.distanceToSquared(q.u.pos) < 3600; WD.L[n++] = q; } else if (q.w.o !== q.o && q.o.parent) q.o.parent.remove(q.o); WD.L.length = n; }
};
// ---- you fell: while help is on the way the choice of a new man waits ----
const _wdMis = updateMission;
updateMission = function (dt) {
  const B = PL.body, M = MISSION; if (B && M && !B.alive && GAME.state === 'play' && wdNeed(B) === 'adr') {
    if (KEY.Space) B.wdOver = true; else if (B.wdBy || netLive() && UNITS.some(u => (u.rplayer || u.remote) && wdFriend(u) && u.alive && u.pos.distanceTo(B.pos) < 40)) { M.respawnT = Math.min(M.respawnT, 2); HUD.msg(Lx({ ru: 'Ты упал. Медик рядом: ', uk: 'Ти впав. Медик поруч: ', en: 'You are down. Help is near: ' }) + Math.ceil(WD.back - (WD.t - B.wdDead)) + ' ' + tr('u_s') + ' · ' + Lx({ ru: 'Пробел — не ждать', uk: 'Пробіл — не чекати', en: 'Space: do not wait' })); }
  }
  _wdMis(dt);
};
const _wdWorld = clearWorld; clearWorld = function () { WD.L.length = 0; WD.beds = []; WD.pat = null; WD.say = 0; _wdWorld(); };
// both materials are drawn once from the start, out of sight, so that the first wound of a battle does not stop the game while the shader is built
for (const [g, m] of [[wdHole(0, 0.062, 0), WD_MAT], [wdBand(0.0605, 0.0605, 0.041, 1, -10), WD_CLOTH]]) { const o = new THREE.Mesh(g, m); o.scale.setScalar(1e-4); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; scene.add(o); }

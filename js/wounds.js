'use strict';
// ======================= WOUNDS =======================
// A bullet or a splinter leaves a wound exactly where it struck: on the man himself, and on the figure that stands in place of the
// health bar. Open wounds bleed until they are dressed (H). A hit leg limps, a broken one only lets you crawl until it is
// splinted; with a hit left arm you reload slowly, with a hit right arm you cannot shoot. Shells throw splinters far beyond their blast.
// Everyone carries three bandages and one home-made splint. The medic carries more of them, kits against concussion, adrenaline that
// brings back a man who fell less than 15 seconds ago, and a field bed that he digs into the ground.
const WD = { t: 0, h: null, L: [], beds: [], rev: 0, tick: 0, bed: 0, cul: 0, say: 0, max: 60, back: 15, look: null, geo: new Map() };
const WD_KIT = { tongs: 1, bandage: 3, splints: 1, adr: 0, kon: 0, beds: 0 }, WD_MED = { tongs: 1, bandage: 10, splints: 4, adr: 3, kon: 3, beds: 1 };
const WD_TIME = { frag: 4, band: 3, splint: 5, kon: 3.5, adr: 3 }, WD_ITEM = { frag: 'tongs', band: 'bandage', bandM: 'bandage', splint: 'splints', splintM: 'splints', kon: 'kon', adr: 'adr' };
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
function wdSplintAdd(par, r, y, L, med) {   // two sticks cut from a branch, or the medic's ladder of wire; tied in three places
  if (med) { const g = new THREE.Group(), w = smat(0x8f9492, 0.45); for (const s of [-1, 1]) for (const z of [-0.025, 0.025]) part(g, CYL(0.0028, 0.0028, L, 6), w, s * (r + 0.008), y, z); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) part(g, CYL(0.002, 0.002, 0.05, 5), w, s * (r + 0.008), y + (i / 11 - 0.5) * L * 0.98, 0, Math.PI / 2); for (const k of [-0.38, 0, 0.38]) { const o = new THREE.Mesh(wdBand(r + 0.01, r + 0.006, 0.035, 1, -10), WD_CLOTH); o.position.y = y + k * L; g.add(o); } par.add(g); return g; }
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
  if (wdLimb(w.part) && Math.random() < (w.big ? 0.9 : w.frag ? 0.13 : 0.33)) wdBreak(u, w.part, w.low, w.S); else if (w.part === 'head' && Math.random() < (w.big ? 0.95 : w.frag ? 0.18 : 0.55)) wdBreak(u, 'head', 0, w.S); L.push(w); wdShow(u, w); if (u.isPlayer) WD.rev++; return w;
}
const wdOff = w => { if (w.o && w.o.parent) w.o.parent.remove(w.o); w.o = null; };
function wdBreak(u, part, low, S) { const B = u.wdB || (u.wdB = {}); if (B[part] && B[part].st === 'open') return; if (B[part]) wdOff(B[part]); B[part] = { st: 'open', low, S }; if (!u.wd) u.wd = []; if (part === 'head') skHit(u, B.head); if (u.isPlayer) { WD.rev++; SND.crack(camera.position); } }
function wdClear(u) { for (const w of u.wd || []) wdOff(w); for (const k in u.wdB || {}) wdOff(u.wdB[k]); u.wd = []; u.wdB = {}; u.kon = 0; u.brs = []; u.brH = u.buH = 0; if (u.isPlayer) WD.rev++; }
// harm without a hole: a bruise, a burn. The figure shows these too, and says when a man is weak from blood he lost: a red screen always has its reason on the panel
const WD_BR = { bruise: { ru: 'ушиб', uk: 'забій', en: 'bruise' }, burn: { ru: 'ожог', uk: 'опік', en: 'burn' } }, wdPct = B => B.hp / (B.maxHp || 100), wdWeak = B => { const h = wdPct(B); return h < 0.3 ? 3 : h < 0.6 ? 2 : h < 0.85 ? 1 : 0; };
const WD_WK = [null, { ru: 'слабость', uk: 'слабкість', en: 'weak' }, { ru: 'сильная слабость: нужен медик', uk: 'сильна слабкість: потрібен медик', en: 'very weak: find a medic' }, { ru: 'на грани жизни: к медику!', uk: 'на межі життя: до медика!', en: 'close to death: get to a medic!' }];
// steel thrown about inside a machine: real wounds, which bleed and can be bandaged
function wdInside(u, dmg) { let k = 0; const op = (u.wd || []).filter(w => w.st === 'open').length; if (op > 2) return 1; for (let i = Math.min(3 - op, dmg > 26 ? 2 : 1); i > 0; i--) { const a = rand(0, 6.283), d = V3(Math.sin(a), 0, Math.cos(a)), q = wdFind(u, wdAim(u, d), d); if (q && wdAdd(u, q, { frag: 1 })) k++; } return k; }
// a bruise hurts and passes: what it took comes back in a minute or so
function wdMark(u, kind, part, loss = 0) { if (kind === 'bruise') { u.brH = Math.min(40, (u.brH || 0) + loss); u.brT = WD.t; u.brQ = 1; } else u.buH = Math.min(50, (u.buH || 0) + loss); const L = u.brs || (u.brs = []), p = part || pick(kind === 'burn' ? ['armL', 'armR', 'chest', 'legL', 'legR'] : ['chest', 'belly', 'armL', 'armR', 'legL', 'legR']), o = L.find(q => q.part === p && q.k === kind); if (o) o.n = Math.min(3, o.n + 1); else { if (L.length > 5) L.shift(); L.push({ k: kind, part: p, x: rand(-0.05, 0.05), y: -rand(0.12, 0.35), low: Math.random() < 0.5 ? 1 : 0, n: 1 }); } WD.rev++; }
// what the wounds do: legs 0…1 limp, 2 crawl; arms 0.5 dressed, 1 hit, 2 broken
function wdFx(u) {
  const F = { leg: 0, armL: 0, armR: 0, head: 0, bleed: 0, open: 0 }; for (const w of u.wd || []) { const v = w.st === 'open' ? 1 : 0.4; if (w.part[0] === 'l') F.leg = Math.max(F.leg, v); else if (w.part[0] === 'a') F[w.part] = Math.max(F[w.part], v); else if (w.part === 'head') F.head = Math.max(F.head, v); if (w.st === 'open') { F.bleed += w.bleed; F.open++; } }
  for (const p in u.wdB || {}) { const v = u.wdB[p].st === 'open' ? 2 : wdSoft(u.wdB[p]), k = p[0] === 'l' ? 'leg' : p; F[k] = Math.max(F[k], v); if (p === 'head' && v === 2) F.bleed += 0.3; } F.bleed = Math.min(3, F.bleed); return F;
}

// ---- who is hit, by what, where ----
const _wdBul = bulletHit; bulletHit = function (b, r, pr, end, D) { WD.h = r && !pr && r.type === 'unit' && r.u.kind === 'man' ? { u: r.u, at: end, dir: D, head: r.part === 'head', big: b.C.kind === 'hmg' } : null; try { return _wdBul(b, r, pr, end, D); } finally { WD.h = null; } };
function wdAim(u, dir) {   // a splinter: any place on the side turned to the blast
  const top = u.prone ? 0.42 : u.crouch ? 1.15 : 1.72, l = Math.hypot(dir.x, dir.z) || 1, s = rand(-0.3, 0.3); return V3(u.pos.x - dir.z / l * s, u.pos.y + rand(0.12, top), u.pos.z + dir.x / l * s);
}
const _wdDmg = damage;
damage = function (u, amount, kind, from, part = 'body', dir = null) {
  if (!wdMan(u) || !u.alive || u.inVeh || u.god || MP.applying) { WD.h = null; const h0 = u && u.hp, q = _wdDmg(u, amount, kind, from, part, dir); if (u && u.isPlayer && u.alive && h0 - u.hp > 1) { const d = h0 - u.hp; if (kind === 'fire') wdMark(u, 'burn', null, d); else if (!(d > 9 && u.inVeh && wdInside(u, d))) wdMark(u, 'bruise', null, d); } return q; }
  const h = WD.h && WD.h.u === u ? WD.h : null, hp = u.hp, ghost = u.mirror || u.remote, boom = !h && dir && (kind === 'blast' || kind === 'heat' || kind === 'mine'); WD.h = null; let q = null;
  if (h) { q = wdFind(u, h.at, h.dir, h.frag ? undefined : h.head || part === 'head'); if (q && wdLimb(q.part)) amount *= 0.7; }
  u.wdHit = amount; const rv = WD.rev, r = _wdDmg(u, amount, kind, from, part, dir); if (!ghost && u.hp >= hp && u.alive) return r;
  if (q) wdAdd(u, q, h);
  else if (boom && amount > 9) for (let i = Math.min(4, 1 + Math.floor(amount / 28)); i > 0; i--) { const p = wdFind(u, wdAim(u, dir), dir); if (p) wdAdd(u, p, { frag: 1 }); }
  if (!ghost && u.alive && kind === 'blast') {
    if (!dir && !from && u.isPlayer && PL.vy < -11) for (const p of amount > 45 ? ['legL', 'legR'] : [pick(['legL', 'legR']), ...(Math.random() < 0.2 ? ['head'] : [])]) wdBreak(u, p, 1);   // a bad fall
    else if (!boom && u.isPlayer && hp - u.hp > 1) wdMark(u, 'bruise', !dir && !from ? pick(['legL', 'legR']) : null, hp - u.hp);   // a fall, a knock
    else if (boom && amount > 24) { if (Math.random() < Math.min(0.45, (amount - 34) / 130)) wdBreak(u, 'head', 0, u.m && u.m.arms && wdSegs(u.m)[0]); u.kon = Math.min(1, Math.max(u.kon || 0, 0.35 + amount / 110)); u.kon0 = u.kon; u.konT = WD.t; if (u.isPlayer) { WD.rev++; HUD.msg(Lx({ ru: 'Контузия', uk: 'Контузія', en: 'Concussion' })); } }
  }
  if (u.isPlayer && u.alive && !ghost && WD.rev === rv && hp - u.hp > 1) wdMark(u, kind === 'fire' || kind === 'heat' ? 'burn' : 'bruise', null, hp - u.hp);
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
  if (b) return b.frag && !b.out ? 'frag' : 'band'; for (const p in u.wdB || {}) if (u.wdB[p].st === 'open') return 'splint'; if (u.isPlayer && u.brs && u.brs.length && PL.bandage > 0) return 'band'; return (u.kon || 0) > 0.02 ? 'kon' : null;
}
const wdShard = u => { let b = null; for (const w of u.wd || []) if (w.st === 'open' && (!b || w.bleed > b.bleed)) b = w; return b && b.frag && !b.out ? b : null; };
function wdApply(u, what) {
  if (what === 'adr') return wdRaise(u); if (!u.alive) return;
  if (what === 'band' || what === 'bandM') { let b = null; for (const w of u.wd || []) if (w.st === 'open' && (!b || w.bleed > b.bleed)) b = w; if (b) { b.st = 'dressed'; wdShow(u, b); } else if (u.isPlayer && u.brs && u.brs.length) { u.brH = Math.min(40, (u.brH || 0) + (u.buH || 0) * 0.6); u.buH = 0; u.brT = -99; u.brQ = 5; u.brs = []; } if (what === 'bandM') u.hp = Math.min(u.maxHp || 100, u.hp + 20); }
  else if (what === 'splint' || what === 'splintM') { for (const p in u.wdB || {}) { const B = u.wdB[p]; if (B.st !== 'open') continue; B.st = 'splint'; B.med = what === 'splintM'; B.k = 0; if (p === 'head') skCap(u, B); else if (B.S && !u.isPlayer) { const y = B.S[5][0] === 'l' ? -0.2 : B.low ? -0.12 : -0.15; B.o = wdSplintAdd(B.S[0], B.S[3], y, B.S[5][0] === 'l' ? 0.36 : 0.24, B.med); } break; } }
  else if (what === 'frag') { const b = wdShard(u); if (b) { b.out = true; b.bleed *= 1.15; } } else if (what === 'kon') u.kon = u.kon0 = 0; if (u.isPlayer) WD.rev++;
}
function wdDress(u) { for (const w of u.wd || []) if (w.st === 'open') { w.st = 'dressed'; wdShow(u, w); } if (u.wdB) for (const p in u.wdB) wdApply(u, 'splintM'); }
// a splinted bone knits: 90 s in the medic's splint, 4 minutes in a home-made one, four times as fast by a field bed
const WD_KNIT = [240, 90], wdSoft = q => q.k > 0.6 ? 0.4 : 0.7;
function wdKnit(u, T) {
  for (const p in u.wdB || {}) {
    const q = u.wdB[p]; if (q.st !== 'splint') continue; q.k = (q.k || 0) + T / WD_KNIT[q.med ? 1 : 0] / (p === 'head' ? 1.6 : 1) * (WD.t - (u.bedAt ?? -9) < 1.2 ? 4 : 1); if (q.k < 1) continue;
    wdOff(q); delete u.wdB[p]; if (p === 'head') { u.wdLeg = 0; if (u.isPlayer) { WD.rev++; HUD.msg(Lx({ ru: 'Череп сросся, повязка снята', uk: 'Череп зрісся, пов’язку знято', en: 'The skull has knit, the bandage is off' })); } } else if (u.isPlayer) { WD.rev++; HUD.msg(Lx(WD_PART[p]) + ': ' + Lx({ ru: 'кость срослась, шина снята', uk: 'кістка зрослася, шину знято', en: 'the bone has knit, the splint is off' })); }
  }
}
const WD_KON = 1200;   // seconds: a day of the game
function wdKonDown(u, T) { if (!(u.kon0 > 0) || u.kon > u.kon0) { u.kon0 = u.kon; } u.kon = Math.max(0, u.kon - u.kon0 * T / WD_KON); if (!u.kon) u.kon0 = 0; }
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
const WD_ASK = { frag: { ru: 'вытащить осколок щипцами', uk: 'витягти осколок щипцями', en: 'pull the splinter out' }, band: { ru: 'перевязать', uk: 'перев’язати', en: 'bandage' }, splint: { ru: 'наложить шину', uk: 'накласти шину', en: 'splint' }, kon: { ru: 'снять контузию', uk: 'зняти контузію', en: 'treat the concussion' }, adr: { ru: 'адреналин: поднять бойца', uk: 'адреналін: підняти бійця', en: 'adrenaline: bring him back' } };
function wdHint() { if (WD.pat) return null; const n = PL.body && wdNeed(PL.body); return n && PL[WD_ITEM[n]] > 0 ? Lx(n === 'splint' && wdBrk(PL.body) === 'head' ? SK_ASK : WD_ASK[n]) + ' (' + PL[WD_ITEM[n]] + ')' : null; }
function wdHeal() {   // H
  if (PL.bandT > 0) return; if (PL.swim) return HUD.msg(Lx({ ru: 'В воде не перевяжешься', uk: 'У воді не перев’яжешся', en: 'Not in the water' })); const u = wdPatient() || PL.body, n = wdNeed(u);
  if (!n) return HUD.msg(PL.body.hp < (PL.body.maxHp || 100) ? PL.body.brH > 0 ? Lx({ ru: 'Повязка наложена, сейчас отпустит', uk: 'Пов’язку накладено, зараз попустить', en: 'It is bandaged, the pain will ease in a moment' }) : PL.beds > 0 ? Lx({ ru: 'Раны перевязаны. Поставь медкровать: лопата, R до «медкровать», держи ЛКМ', uk: 'Рани перев’язані. Постав медліжко: лопата, R до «медліжко», тримай ЛКМ', en: 'The wounds are dressed. Set up your field bed: shovel, R until “field bed”, hold LMB' }) : Lx({ ru: 'Раны перевязаны. Здоровье вернут медик или медкровать', uk: 'Рани перев’язані. Здоров’я повернуть медик або медліжко', en: 'The wounds are dressed. A medic or a field bed will bring your health back' }) : Lx({ ru: 'Ты цел', uk: 'Ти цілий', en: 'You are not hurt' }));
  if (!(PL[WD_ITEM[n]] > 0)) return HUD.msg(n === 'rad' ? Lx({ ru: 'Аптечки АИ-2 нет: нужен медик, медкровать или машина с патронами', uk: 'Аптечки АІ-2 немає: потрібен медик, медліжко або машина з набоями', en: 'No AI-2 kit: find a medic, a field bed or an ammunition truck' }) : n === 'kon' ? Lx({ ru: 'Набор от контузии есть у медика. Сама пройдёт за сутки, на медкровати вдвое быстрее', uk: 'Набір від контузії є в медика. Сама мине за добу, на медліжку вдвічі швидше', en: 'Only the medic has a concussion kit. It passes in a day, twice as fast on a field bed' }) : n === 'splint' ? Lx({ ru: 'Шин нет: нужен медик, медкровать или машина с патронами', uk: 'Шин немає: потрібен медик, медліжко або машина з набоями', en: 'No splints: find a medic, a field bed or an ammunition truck' }) : Lx({ ru: 'Бинтов нет: нужен медик, медкровать или машина с патронами', uk: 'Бинтів немає: потрібен медик, медліжко або машина з набоями', en: 'No bandages: find a medic, a field bed or an ammunition truck' }));
  const T = WD_TIME[n] * (wdFx(PL.body).armL >= 1 ? 1.5 : 1) * (PL.medic ? 0.75 : 1), b = n === 'band' || n === 'frag' ? (u.wd || []).filter(w => w.st === 'open').sort((a, c) => c.bleed - a.bleed)[0] : null; PL.bandT = T; PL.act = { u, n, T, part: b ? b.part : n === 'band' && u.brs && u.brs.length ? u.brs[0].part : Object.keys(u.wdB || {}).find(p => u.wdB[p].st === 'open') || '', frag: b && b.frag }; PL.reloadT = 0; SND.click();
  HUD.msg({ frag: Lx({ ru: 'Вытаскиваешь осколок…', uk: 'Витягуєш осколок…', en: 'Pulling the splinter out…' }), rad: Lx({ ru: 'Принимаешь АИ-2…', uk: 'Приймаєш АІ-2…', en: 'Taking the AI-2 kit…' }), band: Lx({ ru: 'Накладываешь бинт…', uk: 'Накладаєш бинт…', en: 'Bandaging…' }), splint: PL.act.part === 'head' ? Lx({ ru: 'Фиксируешь голову: шина и бинт…', uk: 'Фіксуєш голову: шина й бинт…', en: 'Fixing the head: a splint and gauze…' }) : Lx({ ru: 'Накладываешь шину…', uk: 'Накладаєш шину…', en: 'Splinting…' }), kon: Lx({ ru: 'Набор от контузии…', uk: 'Набір від контузії…', en: 'Treating the concussion…' }), adr: Lx({ ru: 'Колешь адреналин…', uk: 'Колеш адреналін…', en: 'Injecting adrenaline…' }) }[n]);
}
function wdHealDone() { const A = PL.act; PL.act = null; if (!A || !UNITS.includes(A.u) && A.u !== PL.body) return; if (A.n === 'adr' && A.u.alive || !(PL[WD_ITEM[A.n]] > 0)) return; if (A.n !== 'frag') PL[WD_ITEM[A.n]]--; const how = PL.medic && (A.n === 'splint' || A.n === 'band') ? A.n + 'M' : A.n; if (A.u === PL.body) wdApply(A.u, how); else wdGive(A.u, how); SND.click(); HUD.msg(A.n === 'adr' ? Lx({ ru: 'Боец жив!', uk: 'Боєць живий!', en: 'He is alive!' }) : A.n === 'frag' ? Lx({ ru: 'Осколок вышел. Теперь перевяжи (H)', uk: 'Осколок вийшов. Тепер перев’яжи (H)', en: 'The splinter is out. Now bandage it (H)' }) : Lx({ ru: 'Готово', uk: 'Готово', en: 'Done' })); }
const wdKit = () => { const a = [[PL.bandage, { ru: 'бинты', uk: 'бинти', en: 'bandages' }], [PL.splints, PL.medic ? { ru: 'шины', uk: 'шини', en: 'splints' } : { ru: 'самодельные шины', uk: 'саморобні шини', en: 'home-made splints' }], ['', { ru: 'щипцы', uk: 'щипці', en: 'forceps' }]]; if (PL.medic) a.push([PL.adr, { ru: 'адреналин', uk: 'адреналін', en: 'adrenaline' }], [PL.kon, { ru: 'контузия', uk: 'контузія', en: 'concussion' }], [PL.beds, { ru: 'кровать', uk: 'ліжко', en: 'bed' }]); if (foK()) a.push([PL.ai2, { ru: 'АИ-2', uk: 'АІ-2', en: 'AI-2' }], [PL.arad, AR_TX.name]); return '✚ ' + a.map(([n, t]) => Lx(t) + (n === '' ? '' : ' ' + (n || 0))).join(' · '); };

// ---- in your hands: the limb, the gauze going round it, the splint, the syringe ----
// (your own leg or arm is the one your soldier wears; for the body, the head and a comrade there are only the hands and the gauze between them)
let WD_CL2 = null;
function wdView(A) {
  const g = new THREE.Group(), U = g.userData, sl = gnSleeve(PL.side, PL.camo ? camoMat(PL.camo) : null), sk = gnSkin(PL.side), me = PL.body, own = A.u === me, m = me.m, rot = V3(); if (!WD_CL2) { WD_CL2 = WD_CLOTH.clone(); WD_CL2.color.setScalar(0.62); }
  const lim = own && (A.n === 'band' || A.n === 'splint' || A.n === 'frag') && /^(leg|arm)/.test(A.part) && m && m.legs && m.arms ? A.part : '', rt = lim.slice(-1) === 'R', leg = lim[0] === 'l'; U.lim = lim; U.mir = lim === 'armR'; if (U.mir) g.scale.x = -1;   // with a hit right arm the left hand does the work
  if (lim) {
    const q = leg ? m.legs[rt ? 1 : 0].th : m.arms[U.mir ? 1 : 0].el, o = U.limb = q.clone(true), R = leg ? 0.092 : 0.052, y = leg ? -0.33 : -0.115; o.visible = true; o.traverse(e => { e.visible = true; e.layers.set(0); }); o.scale.set(U.mir ? -1 : 1, 1, 1);
    if (leg) { o.position.set(rt ? 0.12 : -0.12, -0.04, 0.2); o.rotation.set(1.571 + 0.06, 0, rt ? 0.07 : -0.07); const kn = o.children.find(e => !e.isMesh && Math.abs(e.position.y + 0.46) < 0.03); if (kn) kn.rotation.set(-0.16, 0, 0); }
    else { o.position.set(-0.2, -0.02, 0.08); o.quaternion.setFromUnitVectors(V3(0, -1, 0), V3(0.7, 0.24, -0.6).normalize()); }
    const mt = new Map(); o.traverse(e => { if (e.isMesh) { const f = n => mt.get(n) || mt.set(n, Object.assign(n.clone(), { onBeforeCompile: n.onBeforeCompile, customProgramCacheKey: n.customProgramCacheKey })).get(n), d = n => { const had = mt.has(n), q = f(n); if (!had && q.color) q.color.multiplyScalar(0.72); return q; }; e.material = Array.isArray(e.material) ? e.material.map(d) : d(e.material); } });   // so close to the eye the cloth and the skin would glare
    g.add(o); o.updateMatrix(); const c = U.c = V3(0, y, 0).applyMatrix4(o.matrix), inv = new THREE.Matrix4().copy(o.matrix).invert(), eye = V3(0, 0.22, 0.47).applyMatrix4(inv), an = Math.atan2(eye.z, eye.x); U.ax = V3(0, 1, 0).transformDirection(o.matrix); U.R = R; U.eye = V3(0, 0.22, 0.47).sub(c); U.eye.addScaledVector(U.ax, -U.eye.dot(U.ax)).normalize(); U.sd = V3().crossVectors(U.ax, U.eye);
    const wo = U.wo = new THREE.Mesh(wdHole(A.frag ? 1 : 0, 0.062, 1), WD_MAT); wo.position.set(Math.cos(an) * (R + 0.003), y, Math.sin(an) * (R + 0.003)); wo.rotation.y = Math.atan2(Math.cos(an), Math.sin(an)); o.add(wo);
    U.turn = []; const n = 6, h = leg ? 0.046 : 0.036; for (let i = 0; i < n; i++) { const e = new THREE.Mesh(wdBand(R * 1.02, R * 1.05, h, 1, i > 1 && i < 4 ? Math.round(an / 0.4) * 0.4 : -10), WD_CL2); e.position.y = y + (i - 2.5) * h * 0.55; o.add(e); U.turn.push(e); }
    U.h = h * 0.55 * 6; U.sp = wdSplintAdd(o, leg ? 0.1 : 0.05, leg ? -0.25 : -0.1, leg ? 0.42 : 0.26, PL.medic); U.sp.traverse(e => { if (e.material === WD_CLOTH) e.material = WD_CL2; });
  }
  const r = U.r = grp(g); U.roll = grp(r); part(U.roll, CYL(0.027, 0.027, 0.055, 22), new THREE.MeshStandardMaterial({ color: 0x5f5a4a, roughness: 0.95 }), 0, 0, 0); part(U.roll, CYL(0.009, 0.009, 0.057, 10), smat(0x6f6a58), 0, 0, 0);
  if (lim) U.roll.quaternion.setFromUnitVectors(V3(0, 1, 0), U.ax); else U.roll.rotation.z = 0.2;
  U.syr = grp(r); part(U.syr, CYL(0.009, 0.009, 0.075, 14), new THREE.MeshStandardMaterial({ color: 0xd8e4e8, roughness: 0.15, transparent: true, opacity: 0.6 }), 0, 0, 0); part(U.syr, CYL(0.0065, 0.0065, 0.045, 10), smat(A.n === 'arad' ? 0x8fd02a : 0xc9803a, 0.3), 0, -0.012, 0); part(U.syr, CYL(0.0012, 0.0012, 0.045, 5), M.silver, 0, -0.058, 0); U.pl = part(U.syr, CYL(0.003, 0.003, 0.05, 6), M.silver, 0, 0.055, 0); part(U.pl, CYL(0.011, 0.011, 0.004, 12), M.silver, 0, 0.025, 0);
  U.ton = grp(r); { const T = U.ton, st = gnMat(0x9aa0a2, 'metal', 0.3, 0.7); U.jaw = []; for (const s of [-1, 1]) { const j = grp(T); part(j, new THREE.CylinderGeometry(0.0022, 0.0032, 0.085, 8), st, s * 0.0035, -0.075, 0, 0, 0, s * 0.045); part(j, new THREE.CylinderGeometry(0.003, 0.0026, 0.085, 8), st, -s * 0.007, 0.008, 0, 0, 0, s * 0.16); part(j, new THREE.TorusGeometry(0.0115, 0.0026, 8, 18), st, -s * 0.024, 0.056, 0); U.jaw.push(j); } part(T, CYL(0.005, 0.005, 0.009, 12), st, 0, -0.034, 0, Math.PI / 2);
    const g2 = new THREE.TetrahedronGeometry(0.0085); g2.scale(0.7, 1.7, 0.5); U.shard = part(T, g2, gnMat(0x3a3c3e, 'metal', 0.45, 0.6), 0, -0.124, 0); }
  U.pill = part(r, CYL(0.007, 0.007, 0.034, 12), smat(0xb03a2a, 0.4), 0.012, 0.004, 0.0);
  const h = grp(r); gnArms(h, [-0.004, 0.03, 0.085], null, sl, sk); h.scale.setScalar(0.9); h.rotation.set(0.45, 0.25, 0); h.position.set(0.012, 0.0, 0.005); bake(h);
  U.l = grp(g); const hw = leg ? 0.06 : 0.03; gnArms(U.l, null, [0, 0, 0, hw], sl, sk); bake(U.l);
  U.box = grp(g); part(U.box, BOX(0.09, 0.022, 0.1), smat(0xd0541c, 0.45), 0, 0.012, 0); part(U.box, BOX(0.092, 0.004, 0.102), smat(0x8f3410, 0.5), 0, 0.012, 0); for (let i = 0; i < 4; i++) part(U.box, CYL(0.007, 0.007, 0.07, 10), smat([0xb03a2a, 0xe0dcc8, 0x3a6ab0, 0xe0dcc8][i], 0.4), -0.03 + i * 0.02, 0.026, 0, Math.PI / 2);
  { const p = new THREE.PlaneGeometry(1, 0.05, 14, 1); U.tape = new THREE.Mesh(p, new THREE.MeshStandardMaterial({ color: 0x5f5a4a, roughness: 0.95, side: THREE.DoubleSide })); U.tape.frustumCulled = false; g.add(U.tape); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); return g;
}
const _wdT = [V3(), V3(), V3(), V3()];
function wdTape(U, a, b, ax, sag) {   // the strip of gauze from a to b, its width along ax
  const p = U.tape.geometry.attributes.position, n = 15; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = -sag * 4 * t * (1 - t); for (let j = 0; j < 2; j++) { const w = (j - 0.5) * 0.046; p.setXYZ(j * n + i, lerp(a.x, b.x, t) + ax.x * w, lerp(a.y, b.y, t) + ax.y * w + y, lerp(a.z, b.z, t) + ax.z * w); } } p.needsUpdate = true; U.tape.geometry.computeVertexNormals();
}
function wdHands() {
  const A = PL.act, on = PL.bandT > 0 && A && !PL.veh; let g = VIEW.med; if (!on) { if (g) g.visible = false; return; }
  if (!g || g.parent !== VIEW.root || g.userData.A !== A) { if (g && g.parent) g.parent.remove(g); g = VIEW.med = wdView(A); g.userData.A = A; VIEW.root.add(g); }
  PL.switchT = Math.max(PL.switchT || 0, 0.2); const U = g.userData, k = 1 - PL.bandT / A.T, up = Math.min(1, k * 7, (1 - k) * 9), band = A.n === 'band', spl = A.n === 'splint', wrap = band || spl, e = up * up * (3 - 2 * up); g.visible = true; VIEW.root.visible = true; g.position.set(0, -0.62 + 0.4 * e, -0.47);
  U.roll.visible = wrap; U.syr.visible = A.n === 'adr' || A.n === 'kon' || A.n === 'arad'; U.box.visible = U.pill.visible = A.n === 'rad'; U.l.visible = !(U.lim && !U.lim.startsWith('leg')); U.tape.visible = wrap; U.ton.visible = A.n === 'frag';
  const [p, q, d, w] = _wdT; if (A.n === 'frag') {   // in, a turn or two, and out with the steel
    const c = smooth(0.12, 0.34, k) * (1 - smooth(0.66, 0.8, k)), tw = Math.sin(k * 26) * smooth(0.3, 0.36, k) * (1 - smooth(0.6, 0.68, k)), o = 1 - smooth(0.34, 0.42, k); U.shard.visible = k > 0.62; U.jaw.forEach((j, i) => j.rotation.z = (i ? 1 : -1) * -0.1 * o); U.ton.rotation.set(0.5, tw * 0.35, 0.3 + tw * 0.08);
    if (U.lim) { U.wo.visible = true; U.turn.forEach(o => o.visible = false); U.sp.visible = false; p.copy(U.c).addScaledVector(U.eye, U.R + 0.015); if (U.l.visible) { U.l.position.copy(U.c).addScaledVector(U.ax, 0.15).add(w.set(-0.015, -U.R - 0.004, 0)); U.l.rotation.set(0.2, 0, -0.5); } } else { p.set(0.0, -0.03, 0.03); U.l.position.set(-0.13, -0.03, 0.0); U.l.rotation.set(0.25, 0, -0.15); }
    q.set(0, -0.124, 0).applyEuler(U.ton.rotation); U.r.position.copy(p).sub(q).add(w.set(0.05, 0.07, 0.06).multiplyScalar(1 - c)); return;
  }
  if (U.lim) {
    const N = 6, t = band ? k : clamp((k - 0.3) / 0.7, 0, 1), a0 = t * N * 6.283, a = a0 - 0.55 * Math.sin(a0); U.wo.visible = band && k < 0.45; U.turn.forEach((o, i) => o.visible = band && k > (i + 0.55) / N); U.sp.visible = spl && k > 0.12; if (spl) { const L = U.sp.children, n = L.length; L.forEach((o, i) => { if (i >= n - 3) o.visible = k > 0.42 + (i - n + 3) * 0.2; }); }
    const s = spl ? (Math.min(2, Math.floor(t * 3)) - 1) * (U.R > 0.07 ? 0.16 : 0.1) : ((t * N - 0.5) / N - 0.5) * U.h, ra = U.R + 0.036;
    d.copy(U.eye).multiplyScalar(Math.cos(a)).addScaledVector(U.sd, Math.sin(a)); p.copy(U.c).addScaledVector(U.ax, s).addScaledVector(d, ra); U.r.position.copy(p);
    q.copy(U.c).addScaledVector(U.ax, s).addScaledVector(U.eye, Math.cos(a - 0.85) * U.R * 1.1).addScaledVector(U.sd, Math.sin(a - 0.85) * U.R * 1.1); wdTape(U, q, p, U.ax, 0);
    if (spl && k < 0.3) { U.tape.visible = U.roll.visible = false; U.r.position.copy(U.c).addScaledVector(U.eye, 0.05).add(w.set(U.R + 0.03, 0, 0.02)); }
    if (U.l.visible) { U.l.position.copy(U.c).addScaledVector(U.ax, 0.15).add(w.set(-0.015, -U.R - 0.004, 0)); U.l.rotation.set(0.2, 0, -0.5); }
  } else if (wrap) {   // the roll goes round him and comes back
    const a = k * 5 * 6.283, x = Math.cos(a), y = Math.sin(a); p.set(0.1 + 0.075 * x, 0.06 + 0.05 * y, -0.02 - 0.05 * y); q.set(-0.115 - 0.012 * x, 0.04 + 0.012 * y, 0.0); U.r.position.copy(p); U.l.position.copy(q).add(w.set(0, -0.012, 0.0)); U.l.rotation.set(0.25, 0, -0.15); d.set(0, 0.9, 0.44).normalize(); q.y += 0.012; w.copy(p); w.y += 0.02; wdTape(U, q, w, d, 0.018 + 0.012 * x);
  } else if (A.n === 'rad') {   // from the orange box to the mouth
    const c = smooth(0.12, 0.3, k), t = smooth(0.4, 0.62, k) * (1 - smooth(0.72, 0.86, k)); U.l.position.set(-0.07, -0.015, 0.0); U.l.rotation.set(0.2, 0.1, 0); U.box.position.set(-0.07, 0.0, 0.0); U.r.position.set(lerp(0.14, -0.02, c) + 0.04 * t, lerp(-0.02, 0.04, c) + 0.13 * t, 0.02 + 0.33 * t); U.pill.visible = k > 0.28 && k < 0.66;
  } else { const c = smooth(0.15, 0.35, k) * (1 - smooth(0.85, 0.95, k)); U.r.position.set(0.05, 0.11 - c * 0.07, -0.03); U.pl.position.y = 0.055 - 0.028 * smooth(0.4, 0.8, k); U.l.position.set(-0.11, -0.05, 0.0); U.l.rotation.set(0.2, 0, -0.1); }
}

// ---- the figure in place of the health bar ----
const wdEl = document.createElement('canvas'), WD_W = 104, WD_H = 206; wdEl.id = 'wound'; wdEl.width = WD_W * 2; wdEl.height = WD_H * 2; const wdTx = document.createElement('div'); wdTx.id = 'woundT';
{ const s = document.createElement('style'); s.textContent = `#hp>span:first-child,#hpBox{display:none}#wound{position:absolute;left:322px;bottom:16px;width:${WD_W}px;height:${WD_H}px;pointer-events:none}#woundT{position:absolute;left:432px;bottom:24px;font-size:13px;line-height:1.45;color:#e6dcc0;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap;background:rgba(12,10,7,.55);padding:3px 9px}#woundT:empty{padding:0}#woundT b{color:#ff6a55;font-weight:600}#woundT i{color:#ffcf6a;font-style:normal}#hud.fpv #wound,#hud.fpv #woundT{visibility:hidden}#wdEye{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse 55% 70% at 22% 4%,rgba(110,4,2,.82),rgba(110,4,2,.35) 45%,transparent 72%)}`; document.head.appendChild(s); }
const wdEye = document.createElement('div'); wdEye.id = 'wdEye'; $('hud').insertBefore(wdEye, $('hud').firstChild); $('hud').append(wdEl, wdTx);
// the limbs on the picture: from the joint to its end; you see the man from behind, so left is left
const WD_L = { armL: [[33, 54, 24, 86, 13], [24, 86, 20, 120, 11]], armR: [[71, 54, 80, 86, 13], [80, 86, 84, 120, 11]], legL: [[43, 112, 40, 152, 17], [40, 152, 39, 194, 13]], legR: [[61, 112, 64, 152, 17], [64, 152, 65, 194, 13]] };
// the head: a round crown, widest over the ears, the cheeks going down to the jaw and the chin
function wdHeadPath(x) { x.beginPath(); x.moveTo(52, 4.5); x.bezierCurveTo(60, 4.5, 64.2, 10, 64, 18); x.bezierCurveTo(63.8, 24, 62.4, 28, 59, 32.4); x.bezierCurveTo(56.6, 35.4, 54.6, 36.2, 52, 36.2); x.bezierCurveTo(49.4, 36.2, 47.4, 35.4, 45, 32.4); x.bezierCurveTo(41.6, 28, 40.2, 24, 40, 18); x.bezierCurveTo(39.8, 10, 44, 4.5, 52, 4.5); x.closePath(); }
function wdShape(x) {
  x.lineCap = x.lineJoin = 'round'; const E = (a, b, c, d) => { x.beginPath(); x.ellipse(a, b, c, d, 0, 0, 7); x.fill(); }; wdHeadPath(x); x.fill(); for (const s of [-1, 1]) E(52 + s * 11.6, 23, 2.2, 4.2); x.beginPath(); x.moveTo(46.5, 30); x.quadraticCurveTo(47.5, 38, 42, 43); x.lineTo(62, 43); x.quadraticCurveTo(56.5, 38, 57.5, 30); x.fill();
  x.beginPath(); x.moveTo(46, 40); x.quadraticCurveTo(31, 43, 29, 53); x.lineTo(34, 82); x.lineTo(34, 112); x.quadraticCurveTo(52, 124, 70, 112); x.lineTo(70, 82); x.lineTo(75, 53); x.quadraticCurveTo(73, 43, 58, 40); x.fill();
  for (const k in WD_L) for (const [a, b, c, d, w] of WD_L[k]) { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } for (const s of [-1, 1]) { x.lineWidth = 10; x.beginPath(); x.moveTo(52 + s * 13, 196); x.lineTo(52 + s * 18, 200); x.stroke(); E(52 + s * 32.5, 125, 5, 7); }
}
const wdCut = document.createElement('canvas'); wdCut.width = wdEl.width; wdCut.height = wdEl.height;
function wdAt(w) {   // the place of a wound on the picture
  const L = WD_L[w.part]; if (!L) return w.part === 'head' ? [52 + w.x / 0.102 * 9, 21 - w.y * 90] : [52 + w.x / 0.205 * 18, 112 - w.y / 0.6 * 68];
  const [a, b, c, d, r] = L[w.low || 0], k = clamp(-w.y / 0.45, 0, 1); return [lerp(a, c, k) + (w.x || 0) / 0.09 * r * 0.36, lerp(b, d, k)];
}
function wdDraw(B) {
  const x = wdEl.getContext('2d'), c = wdCut.getContext('2d'), full = (f, col) => { c.setTransform(2, 0, 0, 2, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, WD_W, WD_H); c.fillStyle = c.strokeStyle = '#fff'; wdShape(c); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, WD_W, WD_H); c.globalCompositeOperation = 'source-over'; if (f) f(); };
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, wdEl.width, wdEl.height); full(null, wdWeak(B) >= 2 ? (wdWeak(B) > 2 ? 'rgba(214,30,18,.95)' : 'rgba(150,26,16,.95)') : 'rgba(10,9,6,.9)'); for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) x.drawImage(wdCut, a, b);
  const g = c.createLinearGradient(0, 0, WD_W, 0); g.addColorStop(0, '#a59d7f'); g.addColorStop(0.5, '#d6cdae'); g.addColorStop(1, '#978f73');
  full(() => { c.strokeStyle = 'rgba(40,34,22,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(34, 104); c.quadraticCurveTo(52, 112, 70, 104); c.moveTo(52, 46); c.lineTo(52, 104); c.moveTo(38, 48); c.lineTo(44, 100); c.moveTo(66, 48); c.lineTo(60, 100); c.moveTo(41.5, 23); c.quadraticCurveTo(52, 31, 62.5, 23); c.moveTo(47, 33.5); c.quadraticCurveTo(52, 37, 57, 33.5); c.stroke(); }, g);
  x.drawImage(wdCut, 0, 0); x.setTransform(2, 0, 0, 2, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round';
  const ln = (col, w, ...p) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  for (const w of B.brs || []) { const [a, b] = wdAt(w), R = 6 + w.n * 2; const q = x.createRadialGradient(a, b, 1, a, b, R); for (const [s, c] of w.k === 'burn' ? [[0, 'rgba(190,40,14,.95)'], [0.6, 'rgba(226,96,30,.8)'], [1, 'rgba(240,150,60,0)']] : [[0, 'rgba(74,30,92,.9)'], [0.6, 'rgba(110,56,110,.7)'], [1, 'rgba(120,90,60,0)']]) q.addColorStop(s, c); x.fillStyle = q; x.beginPath(); x.ellipse(a, b, R * 0.85, R * 1.25, 0, 0, 7); x.fill(); }
  if ((B.kon || 0) > 0.02) {   // concussion: a blast at the side of the head
    const X = 76, Y = 17, R = 11 + 5 * B.kon; for (const [col, k, sh] of [['#5a1206', 1.16, 0], ['#e2480f', 1, 0], ['#ffa21f', 0.7, 0.2], ['#fff3b0', 0.38, 0.4]]) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + sh, r = R * k * (i % 2 ? 0.52 : 0.85 + 0.3 * wdRnd(i * 3 + 1)); x.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } x.closePath(); x.fill(); }
    for (const [a, r] of [[2.7, 6], [3.2, 7], [3.7, 6]]) { x.strokeStyle = 'rgba(255,180,60,.9)'; x.lineWidth = 1.6; x.beginPath(); x.arc(X - R - 2, Y + (a - 3.2) * 12, r * 0.6, 2.4, 3.9); x.stroke(); }
  }
  for (const w of B.wd || []) if (w.st !== 'open') {   // the dressing goes across the limb
    const [a, b] = wdAt(w), L = WD_L[w.part], s = L ? L[w.low || 0] : null, an = s ? Math.atan2(s[3] - s[1], s[2] - s[0]) + 1.571 : 0, r = s ? s[4] * 0.56 : w.part === 'head' ? 12 : 21, cx = s ? lerp(s[0], s[2], clamp(-w.y / 0.45, 0, 1)) : 52; x.save(); x.translate(cx, w.part === 'head' ? 13 : b); x.rotate(an); for (const o of [-3, 0, 3]) ln('#2b271d', 4.4, -r, o + 0.8, r, o - 0.4); for (const o of [-3, 0, 3]) ln(o ? '#e9e3cd' : '#fbf7e6', 2.9, -r, o + 0.8, r, o - 0.4); x.restore(); x.fillStyle = 'rgba(170,30,20,.75)'; x.beginPath(); x.arc(a, w.part === 'head' ? 13 : b, 2.6, 0, 7); x.fill();
  }
  for (const p in B.wdB || {}) { const q = B.wdB[p]; if (p === 'head') { skDraw(x, ln, q); continue; } const [a, b, e, d, r] = WD_L[p][q.low || 0]; if (q.st === 'open') { const mx = (a + e) / 2, my = (b + d) / 2; for (const [col, w] of [['#7a0f08', 5], ['#fff6e0', 2.2]]) ln(col, w, mx - 8, my - 4, mx - 1, my + 3, mx + 1, my - 3, mx + 8, my + 4); } else { for (const s of [-1, 1]) ln('#5a3a1c', 3, a + s * r * 0.55, b + 5, e + s * r * 0.55, d - 5); for (const k of [0.2, 0.5, 0.8]) ln('#efe8d0', 2.6, lerp(a, e, k) - r * 0.6, lerp(b, d, k), lerp(a, e, k) + r * 0.6, lerp(b, d, k)); } }
  for (const w of B.wd || []) if (w.st === 'open') {   // the hole itself, and the blood running from it
    const [a, b] = wdAt(w), n = 9, R = w.big ? 5.4 : w.frag ? 4.4 : 4, dr = Math.min(20, 5 + (WD.t - w.t) * 0.9); ln('rgba(120,6,4,.95)', 2.2, a, b, a + 0.6, b + dr); ln('rgba(150,10,6,.9)', 1.3, a + 2, b, a + 2.2, b + dr * 0.6); x.save(); x.translate(a, b); x.rotate(w.frag ? wdRnd(w.id) * 3 : 0); x.fillStyle = '#c01c10'; x.beginPath(); for (let i = 0; i < n * 2; i++) { const e = i / n * 3.1416, r = R * (i % 2 ? 0.62 : 0.95 + 0.35 * wdRnd(w.id + i)); x.lineTo(Math.cos(e) * r * (w.frag ? 1.6 : 1), Math.sin(e) * r * (w.frag ? 0.7 : 1)); } x.closePath(); x.fill(); x.fillStyle = '#1d0302'; x.beginPath(); x.ellipse(0, 0, R * (w.frag ? 0.8 : 0.42), R * (w.frag ? 0.28 : 0.42), 0, 0, 7); x.fill(); if (w.frag && !w.out) ln('#cfd4d6', 1.5, -1, -0.5, 2.6, -2.6); x.restore();
  }
}
function wdHud(B) {
  const k = B.alive ? 'block' : 'none'; if (wdEl.style.display !== k) wdEl.style.display = wdTx.style.display = k; if (!B.alive) return;
  const key = WD.rev + '|' + wdWeak(B) + '|' + (wdOpen(B) ? Math.floor(WD.t) % 40 : 0) + '|' + CFG.lang + Math.ceil((B.kon || 0) / (B.kon0 || 1) * 20) + '|' + rsKey() + '|' + Object.values(B.wdB || {}).map(q => Math.floor((q.k || 0) * 100)); if (key === WD.key) return; WD.key = key; wdDraw(B);
  const out = [], F = wdFx(B); for (const p in B.wdB || {}) out.push(p === 'head' ? skLine(B.wdB[p]) : B.wdB[p].st === 'open' ? `<b>${Lx(WD_PART[p])}: ${Lx({ ru: 'перелом', uk: 'перелом', en: 'broken' })}</b>` : `${Lx(WD_PART[p])}: ${B.wdB[p].med ? Lx({ ru: 'в шине', uk: 'у шині', en: 'splinted' }) : Lx({ ru: 'в самодельной шине', uk: 'у саморобній шині', en: 'home-made splint' })} ${Math.floor((B.wdB[p].k || 0) * 100)}%`);
  const by = {}; for (const w of B.wd || []) if (w.st === 'open') { const q = by[w.part] || (by[w.part] = { n: 0, f: 0, o: 0 }); if (w.out) q.o++; q.n++; if (w.frag && !w.out) q.f++; } for (const p in by) out.push(`<b>${Lx(WD_PART[p])}: ${by[p].f ? Lx({ ru: 'осколок', uk: 'осколок', en: 'splinter' }) : by[p].o ? Lx({ ru: 'рана', uk: 'рана', en: 'wound' }) : Lx({ ru: 'пуля', uk: 'куля', en: 'bullet' })}${by[p].n > 1 ? ' ×' + by[p].n : ''}</b>`);
  for (const w of B.brs || []) out.push(`${Lx(WD_PART[w.part])}: ${Lx(WD_BR[w.k])}`); { const k = wdWeak(B); if (k) out.push(k > 1 ? `<b>${Lx(WD_WK[k])}</b>` : `<i>${Lx(WD_WK[k])}</i>`); }
  out.unshift(...rsLines()); if ((B.kon || 0) > 0.02) out.push(`<i>${Lx({ ru: 'контузия', uk: 'контузія', en: 'concussion' })} ${Math.ceil(B.kon / (B.kon0 || B.kon) * 20)} ${Lx({ ru: 'мин', uk: 'хв', en: 'min' })}</i>`); if (F.armR >= 1) out.push(`<i>${Lx({ ru: 'стрелять нельзя', uk: 'стріляти не можна', en: 'cannot shoot' })}</i>`); if (F.leg >= 2) out.push(`<i>${Lx({ ru: 'можно только ползти', uk: 'можна лише повзти', en: 'can only crawl' })}</i>`); if (F.open) out.push(`<i>${Lx({ ru: 'кровь идёт: H', uk: 'кров іде: H', en: 'bleeding: H' })}</i>`); wdTx.innerHTML = out.slice(-8).join('<br>');
}

// ---- the player: how he moves, shoots and bleeds ----
const _wdPlayer = updatePlayer;
updatePlayer = function (dt) {
  const B = PL.body; if (!B) return _wdPlayer(dt); const F = B.alive ? wdFx(B) : null, foot = F && !PL.veh && !PL.ride && !PL.chute, crawl = foot && F.leg >= 2 && !PL.swim && !PL.armor, l = MOUSE.l, keys = {}; let cut = false;
  if (foot) {
    if (crawl) PL.proneT = true; if (crawl || F.leg >= 0.7 || F.head >= 2) for (const k of crawl ? ['ShiftLeft', 'ShiftRight', 'Space'] : ['ShiftLeft', 'ShiftRight']) if (KEY[k]) { keys[k] = 1; KEY[k] = false; }
    if (F.armR >= 1 && l && ['pri', 'rpg', 'stinger', 'atgm'].includes(PL.w) && !PL.callMap && !(typeof RC !== 'undefined' && RC.on)) { cut = true; MOUSE.l = false; if (!WD.lh) HUD.msg(F.armR >= 2 ? Lx({ ru: 'Правая рука перебита: нужна шина (H)', uk: 'Права рука перебита: потрібна шина (H)', en: 'Your right arm is broken: splint it (H)' }) : Lx({ ru: 'Правая рука ранена: сначала перевяжи (H)', uk: 'Права рука поранена: спершу перев’яжи (H)', en: 'Your right arm is hit: bandage it first (H)' })); }
    const f = crawl ? 0.75 : F.leg >= 1 ? 0.55 : F.leg >= 0.7 || F.head >= 2 ? 0.7 : F.leg > 0 ? 0.88 : 1; if (f !== PL.wdK) { PL.spdK = (PL.spdK || 1) * f / (PL.wdK || 1); PL.wdK = f; }
  }
  WD.lh = l; const bob = PL.bob; _wdPlayer(dt); if (cut) MOUSE.l = l; for (const k in keys) KEY[k] = true; if (!F || !B.alive) { wdHands(); wdHud(B); wdEye.style.opacity = 0; return; }
  if (F.head >= 2 && (B.kon || 0) < 0.5) { B.kon = B.kon0 = 0.5; WD.rev++; }   // while the skull is open the head swims
  const kon = B.kon || 0, st = GAME.t || 0; if (foot) {
    if (F.armR > 0) PL.spread += (F.armR >= 0.7 ? 0.02 : 0.009) * Math.min(1, dt * 8); if (F.head >= 2) PL.spread += 0.012 * Math.min(1, dt * 8); if (F.leg >= 0.7 && !crawl && PL.onGround) camera.position.y -= Math.max(0, Math.sin(PL.bob)) * 0.07 * Math.min(1, B.spd || 0);   // limping
    if (kon > 0.01) { const f = 0.4 + 0.6 * kon, h = Math.max(0.25, 1 - (WD.t - (B.konT || 0)) / 60);   // the ground rocks under him; the ears clear up after a minute, but not quite
      PL.yaw += (Math.sin(st * 1.3) * 0.34 + Math.sin(st * 0.47 + 1) * 0.2) * f * dt; PL.pitch += (Math.cos(st * 0.9) * 0.24 + Math.sin(st * 0.53) * 0.12) * f * dt; camera.rotation.z += (Math.sin(st * 1.1) * 0.12 + Math.sin(st * 0.37) * 0.07) * f; camera.position.y += Math.sin(st * 1.6) * 0.03 * f; PL.deaf = Math.max(PL.deaf, kon * 1.3 * h); PL.supp = Math.max(PL.supp, kon * 0.6 * h); }
  }
  if (kon) wdKonDown(B, dt); wdEye.style.opacity = F.head >= 1 ? 1 : 0;
  if (GAME.state === 'play' || MP.on) {
    if (F.bleed && !PL.veh && !PL.ride) { B.hp -= F.bleed * 0.42 * (PL.bandT > 0 ? 0.4 : 1) * dt; if (Math.random() < dt * F.bleed && camera.position.distanceTo(B.pos) < 3) SMOKE.add(B.pos.x + rand(-0.2, 0.2), B.pos.y + 0.5, B.pos.z + rand(-0.2, 0.2), 0, -0.5, 0, 0.5, 0.03, 0.05, 0x6a0d0a, 0x4a0a08, 0.9, 0, 0, 9); if (B.hp <= 0) kill(B, B.lastHit || null, 'bullet'); }
    // health does not come back by itself: a medic, the medic's bag or a field bed
  }
  if (B.brH > 0 && WD.t - B.brT > 4) { const k = Math.min(B.brH, dt * 0.6 * (B.brQ || 1)); B.brH -= k; B.hp = Math.min(B.maxHp || 100, B.hp + k); if (B.brH <= 0) { B.brs = (B.brs || []).filter(q => q.k !== 'bruise'); WD.rev++; } }
  if (B.brs && B.brs.length && B.hp >= (B.maxHp || 100) - 0.5) { B.brs = []; WD.rev++; }
  if (B.wd && B.hp >= (B.maxHp || 100) - 0.5 && !F.open && B.wd.length && WD.t - Math.max(...B.wd.map(w => w.t)) > 60) { B.wd.shift(); WD.rev++; }   // an old wound closes
  if (PL.veh && PL.bandT > 0) { if (Math.abs(PL.veh.speed || 0) > 3) { PL.bandT = 0; PL.act = null; HUD.msg(Lx({ ru: 'Перевязка сорвалась: машина едет', uk: 'Перев’язка зірвалася: машина їде', en: 'The bandage slipped: the machine is moving' })); } else if ((PL.bandT -= dt) <= 0) wdHealDone(); }
  if (PL.act && PL.bandT > 0 && PL.act.u !== B && PL.act.u.pos.distanceTo(B.pos) > 3.4) { PL.bandT = 0; PL.act = null; }
  if (PL.act && PL.bandT > 0 && !PL.veh && PL.act.u === B) { const up = 1 - PL.bandT / PL.act.T, y = B.pos.y + 0.98; if (camera.position.y < y) camera.position.y = lerp(camera.position.y, y, Math.min(1, up * 7, (1 - up) * 9)); }   // he sits up to see to himself
  wdHands(); wdHud(B);
};
const _wdRel = reload; reload = function () { const a = PL.reloadT; _wdRel(); if (PL.reloadT > a && PL.body) { const v = wdFx(PL.body).armL; if (v) PL.reloadT *= v >= 2 ? 2.8 : v >= 1 ? 2.2 : 1.35; } };
const _wdKey = playerKey;
// inside a machine that stands still a man can see to himself as well; the hook and the tow bar wait
function wdVehHeal() {
  const V = PL.veh, B = PL.body, n = wdNeed(B); if (!n || PL.bandT > 0) return !!n; const still = Math.abs(V.speed || 0) < 1.5 && (!isAir(V) || V.pos.y - heightAt(V.pos.x, V.pos.z) < 4), tow = canTow(V) || TRH[V.type];
  if (!still) { if (TRH[V.type]) return false; HUD.msg(Lx({ ru: 'Останови машину, чтобы перевязаться', uk: 'Зупини машину, щоб перев’язатися', en: 'Stop the machine to bandage yourself' })); return true; }
  if (tow && !(PL[WD_ITEM[n]] > 0)) return false; PL.swim = false; wdHeal(); return true;
}
playerKey = function (code) {
  const B = PL.body; if (GAME.state === 'play' && B && B.alive && !PL.veh && !PL.ride) { if (code === 'KeyG' && wdFx(B).armR >= 1) return HUD.msg(Lx({ ru: 'Правая рука не слушается', uk: 'Права рука не слухається', en: 'Your right arm does not obey' })); if (code === 'KeyR' && PL.w === 'pri' && PL.bandT > 0) return; }
  if (code === 'KeyH' && GAME.state === 'play' && B && B.alive && PL.veh && PL.veh.alive && wdVehHeal()) return;
  const m = DIG.mode, sb = DIG.sub; _wdKey(code); if (DIG.sub === 'med' && sb !== 'med' && !(PL.beds > 0)) { DIG.sub = TN.modes[(TN.modes.indexOf('med') + 1) % TN.modes.length]; HUD.msg(tr('dm_' + DIG.sub)); } if (DIG.mode === 'med' && m !== 'med' && !(PL.beds > 0)) { DIG.mode = DIG_MODES[(DIG_MODES.indexOf('med') + 1) % DIG_MODES.length]; HUD.msg(tr('dm_' + DIG.mode)); }
};
const _wdPrompt = supPrompt;
supPrompt = function (p) {
  const u = WD.pat = PL.veh || PL.bandT > 0 ? null : wdPatient(); if (!u) return _wdPrompt(p); const n = wdNeed(u); if (!n) return _wdPrompt(p); return 'H — ' + Lx(n === 'splint' && skOpen(u) && wdBrk(u) === 'head' ? SK_ASK : WD_ASK[n]) + (n === 'adr' ? ' (' + Math.max(0, Math.ceil(WD.back - (WD.t - u.wdDead))) + ' ' + tr('u_s') + ')' : '') + (p ? ' · ' + p : '');
};

// ---- the medic: a character for both sides, or the medic's bag as the second weapon ----
const WD_D = { ru: 'Набор медика: 10 бинтов, 4 шины, адреналин, наборы от контузии и медкровать, которую вкапывают в землю.', uk: 'Набір медика: 10 бинтів, 4 шини, адреналін, набори від контузії й медліжко, яке вкопують у землю.', en: 'The medic’s bag: 10 bandages, 4 splints, adrenaline, concussion kits and a field bed dug into the ground.' };
CHARS.sov.splice(1, 0, { id: 'medic', name: { ru: 'Санинструктор', uk: 'Санінструктор', en: 'Medic' }, desc: WD_D, hp: 100, spd: 1.05, gren: 2, band: 10, hat: 'helmet', pri: 'aks74u', sec: 'medkit' });
CHARS.muj.splice(1, 0, { id: 'medic', name: { ru: 'Санитар', uk: 'Санітар', en: 'Medic' }, desc: WD_D, hp: 100, spd: 1.05, gren: 2, band: 10, hat: 'pakol', pri: 'car15', sec: 'medkit' }); SEC_CHOICE.splice(SEC_CHOICE.indexOf('none'), 0, 'medkit');
Object.assign(STR.ru, { sec_medkit: 'Набор медика', dm_med: 'медкровать', digMed: 'Вкапываешь медкровать…', digMedOk: 'Медкровать готова: ляг или стой рядом, раны затянутся' }); Object.assign(STR.uk, { sec_medkit: 'Набір медика', dm_med: 'медліжко', digMed: 'Вкопуєш медліжко…', digMedOk: 'Медліжко готове: ляж або стій поруч, рани затягнуться' }); Object.assign(STR.en, { sec_medkit: 'Medic’s bag', dm_med: 'field bed', digMed: 'Digging the field bed in…', digMedOk: 'The field bed is ready: lie down or stay by it and wounds will close' });
const _wdLoad = giveLoadout; giveLoadout = function (L) { _wdLoad(L); PL.medic = L.sec === 'medkit' || L.char === 'medic'; PL.kit0 = PL.medic ? WD_MED : WD_KIT; };
const _wdSpawn = spawnPlayer; spawnPlayer = function (...a) { const r = _wdSpawn(...a); Object.assign(PL, PL.kit0 || WD_KIT); PL.wdK = 1; PL.act = null; PL.bandT = 0; WD.help = null; if (PL.body) wdClear(PL.body); if (DIG.mode === 'med') DIG.mode = 'trench'; return r; };

// ---- the field bed: a niche in the ground, a stretcher in it, a bag and a flag with the cross (type 19) ----
DIG_MODES.push('med'); TN.modes.push('med'); DIG_NEED.med = 7; DIG_TYPE.med = 19;
let wdCross = null; const wdCrossMat = () => wdCross || (wdCross = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: canvasTex(128, 128, c => { c.fillStyle = '#d9d3c0'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(90,80,60,.16)'; for (let i = 0; i < 60; i++) c.fillRect(wdRnd(i) * 128, wdRnd(i + 99) * 128, 14, 5); c.fillStyle = '#a81c14'; c.fillRect(50, 20, 28, 88); c.fillRect(20, 50, 88, 28); }) }));
const _wdDig = digBuild;
digBuild = function (type, x, y, z, yaw, remote) {
  if (type !== 19) return _wdDig(type, x, y, z, yaw, remote); const inn = y > 1; if (remote && DIG.list.some(D => D.k6 === 19 && Math.abs(D.x - x) < 0.1 && Math.abs(D.z - z) < 0.1)) return null;
  x = +x.toFixed(4); z = +z.toFixed(4); yaw = +yaw.toFixed(4); if (!remote && netLive()) NET.ev.push(['dg', 19, x, inn ? +y.toFixed(2) : 0, z, yaw]); if (DIG.list.length >= DIG.max) { digRemove(DIG.list.shift()); hashBuildings(); }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), d = 0.5, D = { type: 19, k6: 19, yy: 0, x, z, yaw, g: new THREE.Group(), solids: [], pits: [], roofs: [], pm: null }, p = { cx: x, cz: z, ax: rx, az: rz, hl: 1.2, hw: 0.55, d0: d, d1: d, D }; D.d = inn ? y : d; if (inn) { D.yy = y; D.host = wdHost(x, z); } else { D.pits.push(p); PIT.list.push(p); }
  const G = groundH(x, z), b = new THREE.Group(), cv = smat(0x6d6a48), wh = new THREE.MeshStandardMaterial({ color: 0x8f8976, roughness: 0.95 }), y0 = inn ? -y : -d; b.position.set(x, G, z); b.rotation.y = yaw;
  for (const s of [-1, 1]) { const o = part(b, CYL(0.022, 0.022, 2.24, 9), MAT.wood, 0, y0 + 0.27, s * 0.3, 0, 0, Math.PI / 2); o.castShadow = true; for (const e of [-0.8, 0.8]) part(b, CYL(0.016, 0.016, 0.27, 7), MAT.wood, e, y0 + 0.13, s * 0.3); }
  { const g = new THREE.PlaneGeometry(1.9, 0.6, 24, 10), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getY(i); q.setZ(i, -0.05 * (1 - (v / 0.3) ** 2) + 0.006 * Math.sin(u * 23 + v * 9)); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); const c = cv.clone(); c.side = THREE.DoubleSide; part(b, g, c, 0, y0 + 0.285, 0); }
  { const g = new THREE.SphereGeometry(1, 16, 10); g.scale(0.17, 0.055, 0.24); part(b, g, wh, -0.74, y0 + 0.3, 0); const f = new THREE.PlaneGeometry(1.05, 0.66, 20, 12), q = f.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.035 + 0.014 * Math.sin(q.getX(i) * 15 + q.getY(i) * 11) - 0.1 * smooth(0.27, 0.34, Math.abs(q.getY(i)))); f.rotateX(-Math.PI / 2); f.computeVertexNormals(); const c = smat(0x4c5236, 0.97).clone(); c.side = THREE.DoubleSide; part(b, f, c, 0.42, y0 + 0.27, 0); }
  if (inn) return wdBedIn(D, b, y0);
  const gy = (u, v) => groundH(x + rx * u - fx * v, z + rz * u - fz * v) - G, h = gy(-1.05, -0.95); part(b, CYL(0.018, 0.022, 1.9, 8), MAT.wood, -1.35, gy(-1.35, -0.85) + 0.9, -0.85); { const g = new THREE.PlaneGeometry(0.56, 0.42, 12, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.035 * Math.sin(q.getX(i) * 9)); g.computeVertexNormals(); part(b, g, wdCrossMat(), -1.06, gy(-1.35, -0.85) + 1.6, -0.85); }
  part(b, BOX(0.42, 0.26, 0.24), smat(0x4e5534), -0.85, h + 0.12, -0.86); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), wdCrossMat()); o.position.set(-0.85, h + 0.13, -0.86 + s * 0.122); if (s < 0) o.rotation.y = Math.PI; b.add(o); } part(b, CYL(0.03, 0.03, 0.05, 14), wh, -0.5, h + 0.025, -0.82); part(b, CYL(0.028, 0.028, 0.11, 12), M.glass, -0.42, h + 0.055, -0.92);
  b.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); D.g.add(b);
  { const mx = x + fx * 1.25, mz = z + fz * 1.25; if (!PIT.list.some(q => q.D !== D && pitIn(q, mx, mz))) { const g = groundH(mx, mz); digWall(D, mx, mz, rx, rz, 2.3, 0.55, g - 0.25, g + 0.34, MAT.earth); } }   // the spoil towards the enemy
  scene.add(D.g); DIG.list.push(D); WD.beds.push(D); pitHash(); for (const E of DIG.list) if (E.pits.length && Math.hypot(E.x - x, E.z - z) < 16) pitMesh(E); PIT.upT = 0; if (!remote && PL.w === 'shovel' && DIG.mode === 'med') { PL.beds = Math.max(0, (PL.beds || 0) - 1); if (!PL.beds) DIG.mode = 'trench'; } return D;
};
// ---- a bed under a roof: along the wall you face, on the floor, a red cross on the wall over it ----
const wdHost = (x, z) => { const p = PIT.list.find(p => (p.room || p.D.k6 === 18) && pitIn(p, x, z)); return p ? p.D : null; };
Object.assign(STR.ru, { medSide: 'Здесь проход. Встань лицом к глухой стене', medRoom: 'В коридоре тесно: поставь медкровать в комнате', medHas: 'Здесь уже стоит кровать' }); Object.assign(STR.uk, { medSide: 'Тут прохід. Стань обличчям до глухої стіни', medRoom: 'У коридорі тісно: постав медліжко в кімнаті', medHas: 'Тут уже стоїть ліжко' }); Object.assign(STR.en, { medSide: 'There is a way through here. Face a solid wall', medRoom: 'Too narrow here: put the field bed in a room', medHas: 'There is a bed here already' });
function wdBedDig(p, B, fx, fz) {   // null when it stands, or why not
  if (p.hw < 1.4) return 'medRoom'; const f = [fx * p.ax + fz * p.az, -fx * p.az + fz * p.ax], b = [(B.x - p.cx) * p.ax + (B.z - p.cz) * p.az, -(B.x - p.cx) * p.az + (B.z - p.cz) * p.ax], i = Math.abs(f[0]) > Math.abs(f[1]) ? 0 : 1, s = Math.sign(f[i]) || 1, h = [p.hl, p.hw];
  const W = (n, t) => { const u = i ? t : n, v = i ? n : t; return [p.cx + p.ax * u - p.az * v, p.cz + p.az * u + p.ax * v]; }, n = s * (h[i] - 0.52), m = h[1 - i] - 1.3; let why = null;
  for (const t of [clamp(b[1 - i], -m, m), 0, -m, m]) {   // where you stand, or as near as it fits
    let no = null; for (let e = -1.1; e <= 1.11; e += 0.22) { const [x, z] = W(s * (h[i] + 0.15), t + e); if (PIT.list.some(q => q !== p && !q.pool && pitIn(q, x, z))) no = 'medSide'; }
    const [x, z] = W(n, t); if (!no) for (const o of WD.beds) if (o.host === p.D && Math.hypot(o.x - x, o.z - z) < 1.6) no = 'medHas'; if (!no && TN.pools.some(q => Math.hypot(q.x - x, q.z - z) < 1.7)) no = 'medHas';
    if (no) { why = why || no; continue; }
    const [ox, oz] = W(s * h[i], t), dx = ox - x, dz = oz - z; digBuild(19, x, pitDepth(p, x, z), z, Math.atan2(-dx, -dz)); PL.beds = Math.max(0, PL.beds - 1); if (!PL.beds) DIG.sub = 'room'; return null;
  }
  return why;
}
function wdBedIn(D, b, y0) {
  const c = Math.cos(D.yaw), s = Math.sin(D.yaw), H = (u, v) => groundH(D.x + c * u + s * v, D.z - s * u + c * v), i = new THREE.Group(); while (b.children.length) i.add(b.children[0]); i.traverse(o => { if (o !== i) o.position.y -= y0; }); i.position.y = y0;   // the floor follows the slope
  i.rotation.set(-Math.atan2(H(0, 0.3) - H(0, -0.3), 0.6), 0, Math.atan2(H(1, 0) - H(-1, 0), 2)); b.add(i);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), wdCrossMat()); o.position.set(0, y0 + 1.25, -0.5); b.add(o); part(i, BOX(0.42, 0.22, 0.24), smat(0x4e5534), 0.45, 0.11, 0.02);
  b.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); D.g.add(b); scene.add(D.g); DIG.list.push(D); WD.beds.push(D); return D;
}

const _wdGone = digRemove; digRemove = function (D) { _wdGone(D); WD.beds = WD.beds.filter(q => q !== D); if (!DIG.list.includes(D)) for (const q of WD.beds.filter(q => q.host === D)) { DIG.list.splice(DIG.list.indexOf(q), 1); digRemove(q); } };
function wdBeds() {   // twice a second: whoever is by a bed gets better
  for (const D of WD.beds) for (const u of UNITS) {
    if (!wdMan(u) || !u.alive || u.inVeh || u.mirror || u.remote || Math.hypot(u.pos.x - D.x, u.pos.z - D.z) > 2.2 || Math.abs(u.pos.y - groundH(D.x, D.z) + (D.host ? D.d : 0)) > 1.4) continue; const t = u.bedT = (u.bedT || 0) + 0.5; u.bedAt = WD.t; u.hp = Math.min(u.maxHp || 100, u.hp + 2.5); if (u.kon) wdKonDown(u, 0.5);   // on top of what passes by itself: ten minutes here instead of twenty
   
    if (t % 3 !== 0) continue; const n = wdNeed(u); if (n && n !== 'kon') wdApply(u, n === 'splint' ? 'splintM' : n); else if (u.wd && u.wd.length) wdOff(u.wd.shift()); if (u.isPlayer) WD.rev++;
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
  const need = []; for (const u of UNITS) if (wdMan(u) && !u.mirror && !u.remote && !u.wdBy && !u.inVeh && (u.side === 'sov' || u.side === 'muj')) { if (!u.alive ? wdNeed(u) === 'adr' && WD.t - u.wdDead < 11 && heightAt(u.pos.x, u.pos.z) > waterAt(u.pos.x, u.pos.z) - 0.4 : u.isPlayer && !PL.veh && (wdOpen(u) || skOpen(u) || PL.rad >= 2 && wdNeed(u) === 'rad') || u.hp < 45 && wdOpen(u) || !u.isPlayer && skOpen(u) || afOn() && u.ai && u.ai.sh && wdNeed(u) === 'rad') need.push(u); } if (!need.length) return;
  for (const m of UNITS) {
    if (!m.medic || m.mjob || !wdBot(m) || m.kb || m.swim || m.hp < 30) continue; let b = null, bd = 38; for (const p of need) { if (p === m || p.side !== m.side || p.wdBy || m.ai.sh && Math.abs(m.pos.y - p.pos.y) > 1.2 || !p.alive && !(m.adr > 0)) continue; const d = m.pos.distanceTo(p.pos) * (p.isPlayer ? 0.4 : 1); if (d < bd && (m.ai.target && !p.isPlayer ? d < 12 : true)) { b = p; bd = d; } }
    if (b) { b.wdBy = m; m.mjob = { u: b, adr: !b.alive, t: 0, T: 0 }; if (b.isPlayer && WD.t > WD.say) { WD.say = WD.t + 25; HUD.radio(Lx({ ru: 'Медик: держись, бегу к тебе!', uk: 'Медик: тримайся, біжу до тебе!', en: 'Medic: hold on, I am coming!' })); } }
  }
}
const _wdUnits = updateUnits;
updateUnits = function (dt) {
  WD.t += dt; _wdUnits(dt);
  if ((WD.tick -= dt) <= 0) { WD.tick = 0.5; if (WD.beds.length) wdBeds(); if (!MP.client) wdMedics(); for (const u of UNITS) if (u.wdB && u.alive && !u.mirror && !u.remote) wdKnit(u, 0.5);
    for (const u of UNITS) if (u.wd && (u.wd.length || u.wdB && u.wdB.head) && !u.isPlayer && u.alive) { if (u.mirror || u.remote) { if (wdOpen(u) && WD.t - u.wd[u.wd.length - 1].t > 12) wdDress(u); continue; } const F = wdFx(u); u.wdLeg = Math.max(F.leg, F.head >= 2 ? 1 : 0); if ((F.armR >= 1 || F.head >= 2) && u.ai) u.ai.cool = Math.max(u.ai.cool || 0, 0.7); if (F.bleed && u.hp > 12) u.hp = Math.max(12, u.hp - F.bleed * 0.12); } }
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

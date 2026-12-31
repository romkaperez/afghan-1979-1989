'use strict';
// ======================= BURNS =======================
// Fire burns now: whoever stands by a burning wreck, is caught by a fireball, sees a nuclear flash or sits in a burning machine gets a burn on the
// part of the body that was turned to it. Degree I is red skin and passes by itself, II is blisters: it hurts, and must be dressed (H), III is charred
// flesh: the arm or the leg is of little use and the man weakens until it is dressed. Clothes may catch fire: lie down (Z), roll it out, or get into water.
// A burn is kept like a wound (wounds.js): { part, low, S, x, y, z, nx, nz, h, st, o }, h is its depth 0…1.
const BRN = { tick: 0, F: [], el: document.createElement('div'), hand: null, geo: new Map(), n2: 0.25, n3: 0.62, say: -99, op: 0 };
const BN_P = ['armL', 'armR', 'chest', 'legL', 'legR', 'belly', 'head'], bnDeg = b => b.h < BRN.n2 ? 1 : b.h < BRN.n3 ? 2 : 3, bnOwn = u => wdMan(u) && u.alive && !u.mirror && !u.remote, bnSafe = u => u.god || u.isPlayer && CHEAT.god;
const bnWorst = u => { let b = null; for (const q of u.bn || []) if (q.st === 'open' && q.h >= BRN.n2 && (!b || q.h > b.h)) b = q; return b; };
const BN_T = { burn: { ru: 'ожог', uk: 'опік', en: 'burn' }, fire: { ru: 'ОДЕЖДА ГОРИТ', uk: 'ОДЯГ ГОРИТЬ', en: 'YOUR CLOTHES ARE ON FIRE' }, roll: { ru: 'Горишь! Ложись (Z) и сбивай пламя, или в воду', uk: 'Гориш! Лягай (Z) і збивай полум’я, або у воду', en: 'You are on fire! Lie down (Z) to put it out, or get into water' }, out: { ru: 'Пламя сбито', uk: 'Полум’я збито', en: 'The fire is out' }, dead: { ru: 'Ты сгорел', uk: 'Ти згорів', en: 'You burned to death' } };
BRN.el.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse 70% 75% at 50% 42%,transparent 55%,rgba(255,120,20,.35) 80%,rgba(255,80,0,.7))'; $('hud').insertBefore(BRN.el, $('hud').firstChild);

// charred cloth and skin round a raw middle; it lies on a surface of radius R, z points out of the body
function bnGeo(d, R, v) {
  const key = d + '|' + R + '|' + v; if (BRN.geo.has(key)) return BRN.geo.get(key); const P = [], C = [], I = [], n = 20;
  const rows = d > 2 ? [[0, [0.012, 0.009, 0.008]], [0.018, [0.02, 0.011, 0.009]], [0.032, [0.1, 0.014, 0.008]], [0.042, [0.022, 0.012, 0.01]], [0.062, [0.012, 0.01, 0.008]], [0.078, [0.03, 0.023, 0.017]]] : [[0, [0.42, 0.075, 0.05]], [0.016, [0.5, 0.13, 0.08]], [0.03, [0.36, 0.05, 0.035]], [0.041, [0.3, 0.06, 0.04]], [0.052, [0.035, 0.022, 0.016]], [0.064, [0.05, 0.036, 0.026]]];
  rows.forEach(([r, c], j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, w = 1 + 0.5 * (wdRnd(v * 17 + i + (j > 3 ? 40 : 0)) - 0.5) * (j / 5), x = Math.cos(a) * r * w, y = Math.sin(a) * r * w * 1.45, q = 0.75 + 0.5 * wdRnd(i * 5 + j * 13 + v), z = 0.0035 + (d < 3 && j > 0 && j < 4 && wdRnd(i * 3 + j + v) > 0.6 ? 0.0035 : 0) - (j === 5 ? 0.002 : 0), b = x / R; P.push(Math.sin(b) * (R + z), y, Math.cos(b) * (R + z) - R); C.push(c[0] * q, c[1] * q, c[2] * q); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const g = wdMesh(P, C, I); BRN.geo.set(key, g); return g;
}
function bnShow(u, b) {   // on the other men; your own hands are coloured in bnHands
  const d = bnDeg(b); if (b.st !== 'open') { b.dk = 9; return wdShow(u, b); } if (b.dk === d) return; b.dk = d; wdOff(b); if (u.isPlayer || !b.S || d < 2) return;
  const lim = wdLimb(b.part), T = b.part === 'chest' || b.part === 'belly', o = new THREE.Mesh(bnGeo(d, lim ? 0.062 : b.part === 'head' ? 0.105 : 0.18, b.v), WD_MAT); o.position.set(b.x, b.y, b.z).addScaledVector(V3(b.nx, 0, b.nz), T ? 0.024 : 0.004); o.rotation.y = Math.atan2(b.nx, b.nz); o.scale.setScalar(b.part === 'head' ? 0.7 : T ? 1.7 : 1.05);
  b.S[0].add(o); b.o = o; WD.L.push({ u, w: b, o }); if (WD.L.length > WD.max) { const q = WD.L.shift(); q.o.parent && q.o.parent.remove(q.o); }
}
// h: how deep; dir: the way the heat goes (none: from all sides)
function bnAdd(u, h, part, dir) {
  if (!wdMan(u) || !(h > 0) || bnSafe(u)) return null; const L = u.bn || (u.bn = []), p = part || pick(BN_P); let b = L.find(q => q.part === p);
  if (!b) {
    const S = u.m && u.m.arms && u.m.legs && u.m.torso && u.m.head ? wdSegs(u.m).filter(s => s[5] === (p === 'belly' ? 'chest' : p)) : [], low = S.length > 1 && Math.random() < 0.6 ? 1 : 0, s = S[low] || null, a = dir ? Math.atan2(-dir.z, -dir.x) + (u.isPlayer ? PL.yaw : u.yaw || 0) + rand(-0.6, 0.6) : rand(0, 6.283), nx = Math.cos(a), nz = Math.sin(a);
    b = { id: ++wdId, part: p, low, S: s, h: 0, st: 'open', v: Math.floor(rand(0, 4)), nx, nz, x: s ? nx * s[3] : 0, z: s ? nz * s[4] : 0, y: p === 'belly' ? 0.17 : p === 'chest' ? rand(0.32, 0.46) : p === 'head' ? 0.02 : rand(-0.24, -0.12), t: WD.t }; L.push(b); if (!u.wd) u.wd = []; if (!u.wdB) u.wdB = {};
  }
  const d0 = bnDeg(b); b.h = Math.min(1, b.h + h); if (b.st !== 'open' && h > 0.05) { b.st = 'open'; b.dk = 0; } bnShow(u, b); if (u.isPlayer && (d0 !== bnDeg(b) || h > 0.05)) WD.rev++; return b;
}
// a burst of heat: it takes the parts on that side, and health with them
function bnHit(u, h, dir, hp) { if (!bnOwn(u) || bnSafe(u) || u.inVeh) return; const n = h > 0.5 ? 3 : h > 0.2 ? 2 : 1, P = [...BN_P].sort(() => Math.random() - 0.5); for (let i = 0; i < n; i++) bnAdd(u, h * rand(0.65, 1), P[i], dir); bnHurt(u, hp); }
function bnHurt(u, hp) { if (!(hp > 0) || bnSafe(u) || !u.alive) return; u.hp -= hp; if (u.hp <= 0) { u.hp = 0; kill(u, u.bnBy && u.bnBy.side !== u.side ? u.bnBy : null, 'fire'); if (u.isPlayer && !u.alive) HUD.radio(Lx(BN_T.dead)); } }
const bnWet = u => { const g = u.pos; return waterAt(g.x, g.z) > g.y + 0.25; };
function bnLight(u, by) { if (!bnOwn(u) || bnSafe(u) || u.bnF > 0 || u.inVeh || bnWet(u)) return; u.bnF = 12; u.bnR = 0; u.bnBy = by || null; if (u.isPlayer) { HUD.warn(Lx(BN_T.fire)); HUD.msg(Lx(BN_T.roll)); SND.hurt(); } }
function bnOut(u) { u.bnF = 0; if (u.isPlayer) { HUD.msg(Lx(BN_T.out)); WD.rev++; } else if (u.bnL) { u.bnL = 0; cyStand(u); } }

// ---- where the heat comes from ----
function bnFires(T) {   // burning wrecks and burning ground
  const F = BRN.F; F.length = 0; for (const f of FIRES) { if (f.t < 3) continue; const p = V3().copy(f.off); if (f.obj && f.obj !== scene) f.obj.localToWorld(p); F.push([p, f.size]); }
  for (const u of UNITS) {
    if (!wdMan(u) || u.isPlayer && (PL.ride || PL.chute)) continue; u.bnA = null; if (!F.length || !bnOwn(u) || u.inVeh) continue; if (u.isPlayer && PL.veh) continue;
    for (const [p, s] of F) {
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz), R = s * 1.5 + 0.8, y = u.pos.y - p.y; if (d > R + 1.5 || y > 2 || y < -2.6) continue; if (u.ai) u.bnA = [dx / (d || 1), dz / (d || 1)]; if (d > R) continue;
      const c = s * 0.75, dir = V3(dx, 0, dz); if (d < c) { bnAdd(u, 0.34 * T, pick(['legL', 'legR', 'legL', 'legR', 'armL', 'armR', 'belly']), dir); bnHurt(u, 7 * T); if (u.alive && Math.random() < 0.55 * T) bnLight(u); }
      else { const k = 1 - (d - c) / (R - c); bnAdd(u, 0.05 * k * T, pick(['armL', 'armR', 'legL', 'legR', 'chest']), dir); bnHurt(u, 1.5 * k * T); } if (!u.alive) break;
    }
  }
  const V = PL.veh || PL.ride, B = PL.body; if (V && B && B.alive && !isAir(V) && V.pm && V.pm.fire > 0) { bnAdd(B, 0.035 * T, pick(['armL', 'armR', 'legL', 'legR', 'head'])); bnHurt(B, 0.9 * T); }   // the heat inside a burning machine
}
const _brnBlast = blast; blast = function (p, size, radius, dmg, from, kind = 'blast') {   // the fireball
  const c = V3().copy(p), r = _brnBlast(p, size, radius, dmg, from, kind); if (size < 2 || size > 13 || !(dmg > 50) || radius > 150) return r; const R = size * 2.2 + (size === 9 ? 14 : 0), o = V3(c.x, c.y + 0.6, c.z);
  for (const u of [...UNITS]) { if (!bnOwn(u) || u.inVeh || u.isPlayer && (PL.veh || PL.ride)) continue; const e = unitCenter(u, V3()), d = e.distanceTo(o); if (d > R || !losClear(o, e)) continue; const k = 1 - d / R; u.bnBy = from; bnHit(u, 0.1 + k * 0.7, e.sub(o), k * 14); if (u.alive && Math.random() < k * (size === 9 ? 0.9 : 0.35)) bnLight(u, from); }
  return r;
};
const _brnNuke = nkBoom; nkBoom = function (at, by, show) {   // the light of a nuclear blast burns whoever it can see, kilometres away
  _brnNuke(at, by, show); if (show) return; const o = V3(at.x, at.y + 150, at.z), K = MISSION && MISSION.nk;
  for (const u of [...UNITS]) {
    if (!bnOwn(u) || u.inVeh || u.isPlayer && (PL.veh || PL.ride || K && MISSION.t - (K.spawnT ?? 0) < 10)) continue; const d = u.pos.distanceTo(o); if (d > 3200) continue; const e = unitCenter(u, V3()); if (foRoof(u) || foLevel(u.pos) || !losClear(o, e)) continue;
    bnHit(u, clamp(Math.pow(1000 / d, 1.7) * 0.6, 0.05, 0.95), e.sub(o), clamp((1500 - d) / 40, 0, 40)); if (u.alive && d < 1100 && Math.random() < 0.6) bnLight(u, by);
  }
};
const _brnMark = wdMark; wdMark = function (u, kind, part, loss = 0) {   // what the rest of the game calls a burn
  if (kind !== 'burn') return _brnMark(u, kind, part, loss); const h = loss / 45, P = part ? [part] : [...BN_P].sort(() => Math.random() - 0.5).slice(0, loss > 18 ? 3 : 1); for (const p of P) bnAdd(u, h * rand(0.7, 1.1), p); if (loss > 20 && !PL.veh && Math.random() < 0.6) bnLight(u, u.lastHit);
};
const _brnBail = damage; damage = function (u, amount, kind, from, ...a) {   // the men who get out of a machine that blows up
  const out = wdMan(u) && !u.isPlayer && amount === 70 && kind === 'blast' && !a.length, r = _brnBail(u, amount, kind, from, ...a); if (out && bnOwn(u)) { bnHit(u, 0.55, null, 0); if (Math.random() < 0.4) bnLight(u, from); } return r;
};
const _brnRain = foPlayer; foPlayer = function (K, T) { _brnRain(K, T); const B = PL.body; if (K.aft && AF.wet && B && B.alive && MISSION.t - K.spawnT > 10) bnAdd(B, 0.006 * T, pick(PL.mask ? ['armL', 'armR'] : ['head', 'armL', 'armR'])); };   // acid rain

// ---- treatment: H, the medic, the field bed ----
const bnFirst = n => n === 'frag' || n === 'splint' || n === 'adr';
const _brnNeed = wdNeed; wdNeed = function (u) { const n = _brnNeed(u); return u.alive && !bnFirst(n) && n !== 'band' && bnWorst(u) && !(u.bnF > 0) ? 'band' : n; };
const _brnApply = wdApply; wdApply = function (u, what) {
  const b = (what === 'band' || what === 'bandM') && u.alive && !wdOpen(u) && bnWorst(u); if (!b) return _brnApply(u, what);
  b.st = 'dressed'; bnShow(u, b); if (what === 'bandM') u.hp = Math.min(u.maxHp || 100, u.hp + 12); if (u.isPlayer) WD.rev++;
};
const _brnDress = wdDress; wdDress = function (u) { _brnDress(u); for (const b of u.bn || []) if (b.st === 'open' && b.h >= BRN.n2) { b.st = 'dressed'; bnShow(u, b); } };
const _brnClear = wdClear; wdClear = function (u) { for (const b of u.bn || []) wdOff(b); u.bn = []; u.bnF = 0; _brnClear(u); };
const _brnHeal = wdHeal; wdHeal = function () { if (PL.body && PL.body.bnF > 0) return HUD.msg(Lx(BN_T.roll)); const was = PL.act; _brnHeal(); const A = PL.act; if (A && A !== was && A.n === 'band' && !wdOpen(A.u)) { const b = bnWorst(A.u); if (b) { A.part = b.part; A.burn = bnDeg(b); } } };
const _brnView = wdView; wdView = function (A) { const g = _brnView(A); if (A.burn && g.userData.wo) g.userData.wo.geometry = bnGeo(A.burn, 0.062, 1); return g; };
const _brnFx = wdFx; wdFx = function (u) {   // a burnt arm shakes and is slow, a burnt leg limps
  const F = _brnFx(u); for (const b of u.bn || []) { const d = bnDeg(b); if (d < 2) continue; const v = b.st !== 'open' ? d > 2 ? 0.5 : 0.3 : d > 2 ? 1 : 0.6; if (b.part[0] === 'l') F.leg = Math.max(F.leg, v); else if (b.part[0] === 'a') F[b.part] = Math.max(F[b.part], v); } return F;
};

// ---- time: the burn draws strength, heals, cools in water ----
function bnTime(u, T) {
  if (!u.bn || !u.bn.length) return; const bed = WD.t - (u.bedAt ?? -9) < 1.2, wet = bnWet(u); let drain = 0;
  for (let i = u.bn.length - 1; i >= 0; i--) {
    const b = u.bn[i], d = bnDeg(b), op = b.st === 'open'; if (op && d > 1) drain += d > 2 ? 0.3 : 0.08; if (wet && op && (b.cool || 0) < 0.2) { b.cool = (b.cool || 0) + 0.012 * T; b.h -= 0.012 * T; }
    if (!(u.bnF > 0) && (!op || d < 2)) b.h -= (op ? 0.0028 : d > 2 ? 0.0009 : 0.0016) * (bed ? 6 : 1) * T; if (b.h <= 0.005 || !op && b.h < 0.06) { wdOff(b); u.bn.splice(i, 1); if (u.isPlayer) WD.rev++; continue; }
    if (op) bnShow(u, b); if (u.isPlayer && b.kd !== d) { b.kd = d; WD.rev++; }
  }
  drain = Math.min(0.7, drain); if (drain && (u.hp > 20 || drain > 0.29)) bnHurt(u, drain * T);
  if (!u.isPlayer && u.alive) { const F = wdFx(u); u.wdLeg = Math.max(F.leg, F.head >= 2 ? 1 : 0); if (F.armR >= 1 && u.ai) u.ai.cool = Math.max(u.ai.cool || 0, 0.7); const b = bnWorst(u); if (b && !(u.bnF > 0)) { if (u.bnAt == null) u.bnAt = WD.t + rand(20, 50); else if (WD.t > u.bnAt && !(u.ai && u.ai.target)) { b.st = 'dressed'; bnShow(u, b); u.bnAt = null; } } }
}
function bnBurn(u, T) {   // clothes on fire
  if (!(u.bnF > 0)) return; if (!u.alive || u.inVeh) { u.bnF = 0; return; } const low = u.isPlayer ? u.prone : u.bnL > 0, run = u.isPlayer && Math.hypot(u.vel.x, u.vel.z) > 3; u.bnF -= T * (run ? 0.7 : 1); if (low) u.bnR += T;
  if (bnWet(u) || PL.swim && u.isPlayer || u.bnR > 2.6 || u.bnF <= 0) return bnOut(u); const k = low ? 0.5 : run ? 1.4 : 1; bnAdd(u, 0.3 * k * T, pick(BN_P)); bnHurt(u, 4.5 * k * T);
}
const _brnUnits = updateUnits; updateUnits = function (dt) {
  _brnUnits(dt); if ((BRN.tick -= dt) > 0) return; const T = 0.25 - BRN.tick; BRN.tick = 0.25; bnFires(T); for (const u of [...UNITS]) if (wdMan(u) && (u.bn || u.bnF > 0) && u.alive && !u.mirror && !u.remote) { bnBurn(u, T); if (u.alive) bnTime(u, T); }
};
const bnGlow = (x, y, z, s, vx = 0, vz = 0) => { flame(x + rand(-0.16, 0.16), y + rand(-0.1, 0.1), z + rand(-0.16, 0.16), vx + rand(-0.2, 0.2), rand(0.7, 1.6), vz + rand(-0.2, 0.2), rand(0.22, 0.5), 0.26 * s, 0.34 * s, rand(0.75, 1), 0.15, 0.08, 0.9, 0.05, 0.25, -1.4); if (Math.random() < 0.25) SMOKE.add(x, y + 0.5, z, rand(-0.2, 0.2), rand(0.9, 1.7), rand(-0.2, 0.2), rand(1, 2.2), 0.25, 1.1, 0x25211d, 0x6a645a, 0.45, 0, 0.4, -0.05); };
// ---- a soldier on fire runs a few steps, falls and rolls; the others keep away from the flames ----
const _brnMan = updateMan; updateMan = function (u, dt) {
  if (!(u.bnF > 0) || !bnOwn(u) || u.isPlayer || u.kb || u.inVeh || u.chute || u.carry || u.passenger) return _brnMan(u, dt);
  const t = 12 - u.bnF, near = camera.position.distanceToSquared(u.pos) < 4e4; u.hitT = (u.hitT ?? 99) + dt; if (near && Math.random() < dt * 60) bnGlow(u.pos.x + rand(-0.15, 0.15), u.pos.y + (u.bnL ? 0.3 : rand(0.4, 1.4)), u.pos.z + rand(-0.15, 0.15), 1.2, u.bnL ? 0 : -Math.sin(u.yaw) * (u.spd || 0) * 0.95, u.bnL ? 0 : -Math.cos(u.yaw) * (u.spd || 0) * 0.95);
  if (t < 1.8) { const a = u.bnW ?? (u.bnW = rand(0, 6.283)), q = a + Math.sin(t * 4 + u.id) * 0.6; walkTo(u, u.pos.x + Math.sin(q) * 8, u.pos.z + Math.cos(q) * 8, 4.8, dt); u.crouch = u.prone = false; u.yaw = angLerp(u.yaw, u.moveYaw || 0, Math.min(1, dt * 8)); u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; u.root.visible = true; if (near) { animSoldier(u.m, dt, u.spd, false, 0.3, false, false); if (u.m.arms) u.m.arms.forEach((m, i) => { m.sh.rotation.set(2.1 + Math.sin(t * 17 + i * 2) * 0.7, 0, (i ? -1 : 1) * 0.5); m.el.rotation.set(0.9, 0, 0); }); } return; }
  u.bnL = 1; u.bnW = null; u.prone = true; u.vel && u.vel.set(0, 0, 0); cyLie(u, u.pos.y, u.yaw, 0); if (near && u.m.body) u.m.body.rotation.y = Math.sin(t * 5) * 1.5;   // from side to side
};
const _brnWalk = walkTo; walkTo = function (u, x, z, v, dt) { const a = u.bnA; if (a && !(u.bnF > 0)) { const dx = x - u.pos.x, dz = z - u.pos.z, l = Math.hypot(dx, dz) || 1; if (dx / l * a[0] + dz / l * a[1] < 0.5) { const s = dx * -a[1] + dz * a[0] < 0 ? -1 : 1; x = u.pos.x + (a[0] * 0.9 - a[1] * s) * 6; z = u.pos.z + (a[1] * 0.9 + a[0] * s) * 6; } } return _brnWalk(u, x, z, v, dt); };

// ---- what you see: your hands, flames before your eyes, the figure ----
function bnHands() {
  let d = 0; for (const b of PL.body && PL.body.bn || []) if (b.part[0] === 'a' && b.st === 'open') d = Math.max(d, bnDeg(b)); const m = gnSkin(PL.side), key = PL.side + d; if (BRN.hand === key) return; BRN.hand = key;
  for (const s of ['sov', 'muj']) { const q = gnSkin(s); if (!q.userData.bn0) q.userData.bn0 = q.color.clone(); q.color.copy(q.userData.bn0); } if (d) { const k = [0, [1, 0.72, 0.68], [0.92, 0.42, 0.34], [0.34, 0.2, 0.16]][d]; m.color.r *= k[0]; m.color.g *= k[1]; m.color.b *= k[2]; }
}
const _brnPlayer = updatePlayer; updatePlayer = function (dt) {
  _brnPlayer(dt); const B = PL.body; if (!B) return; bnHands(); const on = B.alive && B.bnF > 0; BRN.op = lerp(BRN.op, on ? 0.8 + 0.2 * Math.sin((GAME.t || 0) * 23) : 0, Math.min(1, dt * 7)); const o = BRN.op < 0.02 ? 0 : Math.round(BRN.op * 25) / 25; if (o !== BRN.o) BRN.el.style.opacity = BRN.o = o;
  if (!on) return; const c = camera.position, f = V3(0, 0, -1).applyEuler(camera.rotation); f.y = 0; f.normalize(); if (Math.random() < dt * 30) { const s = rand(-0.5, 0.5); bnGlow(c.x + f.x * 0.75 - f.z * s, c.y - (B.prone ? 0.25 : 0.75), c.z + f.z * 0.75 + f.x * s, 0.7); }
  if (AU.ctx && Math.random() < dt * 22) burst(AU.master, anow(), 'bandpass', rand(500, 2600), 0.8, rand(0.02, 0.07), rand(0.08, 0.22), 0.002); if (B.prone) camera.rotation.z += Math.sin((GAME.t || 0) * 5) * 0.35;
};
const _brnDraw = wdDraw; wdDraw = function (B) {
  _brnDraw(B); if (!B.bn || !B.bn.length) return; const x = wdEl.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.lineCap = 'round';
  for (const b of B.bn) {
    const [a, c] = wdAt(b), d = bnDeg(b), L = WD_L[b.part], s = L ? L[b.low || 0] : null, r = s ? s[4] * 0.5 : b.part === 'head' ? 8 : 12, l = r * (s ? 1.9 : 1.15), an = s ? Math.atan2(s[3] - s[1], s[2] - s[0]) - 1.571 : 0, cx = s ? lerp(s[0], s[2], clamp(-b.y / 0.45, 0, 1)) : a; x.save(); x.translate(cx, c); x.rotate(an);
    if (b.st === 'open') {
      const blob = (k, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 16; i++) { const e = i / 16 * 6.283, q = k * (0.82 + 0.34 * wdRnd(b.id * 3 + i)); x.lineTo(Math.cos(e) * r * q, Math.sin(e) * l * q); } x.closePath(); x.fill(); };
      if (d === 1) blob(0.95, 'rgba(232,96,70,.6)'); else if (d === 2) { blob(1.08, 'rgba(214,70,34,.95)'); blob(0.75, 'rgba(238,120,72,.95)'); for (let i = 0; i < 6; i++) { x.fillStyle = '#ffe2b0'; x.beginPath(); x.arc((wdRnd(b.id + i) - 0.5) * r * 1.2, (wdRnd(b.id * 2 + i) - 0.5) * l * 1.2, 1.3, 0, 7); x.fill(); } }
      else { blob(1.15, 'rgba(190,40,14,.95)'); blob(0.92, '#1a0f0b'); x.strokeStyle = '#e2521c'; x.lineWidth = 1.1; for (let i = 0; i < 4; i++) { const q = (i - 1.5) * l * 0.36; x.beginPath(); x.moveTo(-r * 0.6, q); x.lineTo(-r * 0.1, q + 2); x.lineTo(r * 0.55, q - 1.5); x.stroke(); } }
    } else for (const [col, w] of [['#2b271d', 4.4], ['#f1ebd6', 2.9]]) for (const o of [-4.5, -1.5, 1.5, 4.5]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(-r * 1.1, o + 0.8); x.lineTo(r * 1.1, o - 0.6); x.stroke(); }
    x.restore();
  }
};
const _brnLines = rsLines; rsLines = function () {
  const q = _brnLines(), B = PL.body; if (!B) return q; for (const b of B.bn || []) { const d = bnDeg(b), t = `${Lx(WD_PART[b.part])}: ${Lx(BN_T.burn)} ${['', 'I', 'II', 'III'][d]}`; q.push(b.st !== 'open' ? `${t} ✚` : d > 1 ? `<b>${t}</b>` : `<i>${t}</i>`); } if (bnWorst(B)) q.push(`<i>${Lx({ ru: 'перевяжи ожог: H', uk: 'перев’яжи опік: H', en: 'dress the burn: H' })}</i>`); return q;
};
{ const o = new THREE.Mesh(bnGeo(2, 0.062, 0), WD_MAT); o.scale.setScalar(1e-4); o.frustumCulled = false; scene.add(o); }

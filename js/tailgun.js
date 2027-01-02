'use strict';
// ======================= GUNS IN THE TAIL =======================
// The Il-28, Tu-95, Tu-22M3, An-12 and Il-76 have two 23 mm cannon in the tail, the B-52 four heavy machine guns. The gunner works them by himself, for the player and for the
// computer alike: he watches the sky behind, turns the guns with a lead and fires bursts at an enemy aircraft that comes near. Shot, he falls silent (u.dmg.tgn); his rounds run out too.
// at: the turret, +z is back; az, el: how far it turns; gl: a glazed cabin
const TGN = { far: 1350, turn: 1.9, T: {
  il28: { at: [0, 0.1, 8.12], cal: 'gsh23', n: 450, az: 1.2, el: [-0.7, 1.05], len: 1.15, r: 0.46, w: 0.15 },
  tu95: { at: [0, 0.0, 22.95], cal: 'gsh23', n: 700, az: 1.15, el: [-0.7, 1.0], len: 1.3, r: 0.5, w: 0.16 },
  tu22: { at: [0, 0.1, 20.05], cal: 'gsh23', n: 600, az: 0.75, el: [-0.55, 0.55], len: 1.0, r: 0.34, w: 0.06, radar: 1 },
  an12: { at: [0, 1.35, 18.1], cal: 'gsh23', n: 500, az: 1.1, el: [-0.6, 1.0], len: 1.1, r: 0.42, w: 0.14 },
  il76: { at: [0, 1.85, 22.9], cal: 'gsh23', n: 500, az: 1.1, el: [-0.6, 0.9], len: 1.1, r: 0.42, w: 0.14 },
  b52: { at: [0, 0.85, 24.15], cal: 'hmg', n: 1200, az: 0.95, el: [-0.75, 0.75], len: 1.1, r: 0.42, w: 0.12, four: 1, radar: 1 } } };
function tgnBuild(t) {
  const D = TGN.T[t], g = new THREE.Group(), m = smat(t === 'b52' ? 0x4a4d44 : 0x8f9698, 0.5), yaw = grp(g), pit = grp(yaw); part(yaw, new THREE.SphereGeometry(D.r, 20, 14), m, 0, 0, 0); part(pit, BOX(D.w * 2 + 0.14, D.four ? 0.3 : 0.16, 0.3), m, 0, 0, D.r * 0.9);
  for (const s of [-1, 1]) for (const y of D.four ? [-0.08, 0.08] : [0]) { tubeZ(pit, 0.03, D.len, M.black, s * D.w, y, D.r * 0.8 + D.len / 2, 10); tubeZ(pit, 0.042, 0.16, M.steel, s * D.w, y, D.r * 0.8 + D.len - 0.08, 10); }
  g.position.set(...D.at); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return { g, yaw, pit };
}
for (const t in TGN.T) if (VSPEC[t]) { const b = VSPEC[t].build; VSPEC[t].build = (...a) => { const m = b(...a); m.tgn = tgnBuild(t); m.root.add(m.tgn.g); return m; }; }
function tgnMan(b, x, y, z, d) {   // a man of the crew behind the glass, seen from outside; d: 1 looks forward, -1 back; y: his eyes
  const g = new THREE.SphereGeometry(0.135, 16, 11); g.scale(0.95, 1, 1.08); part(b, g, AIR.helm, x, y, z); part(b, BOX(0.19, 0.085, 0.07), M.black, x, y + 0.005, z - 0.115 * d); part(b, BOX(0.1, 0.09, 0.1), AIR.dash, x, y - 0.085, z - 0.115 * d);
  const c = new THREE.SphereGeometry(0.22, 16, 12); c.scale(1, 1.25, 0.62); part(b, c, AIR.suit, x, y - 0.38, z + 0.02 * d); for (const s of [-1, 1]) { barTo(b, [x + s * 0.2, y - 0.25, z], [x + s * 0.2, y - 0.44, z - 0.16 * d], 0.085, AIR.suit); barTo(b, [x + s * 0.2, y - 0.44, z - 0.16 * d], [x + s * 0.1, y - 0.38, z - 0.36 * d], 0.07, AIR.suit); }
}
const _tgA = V3(), _tgB = V3(), _tgQ = new THREE.Quaternion();
function tgnFind(u, D, o) {
  let b = null, bd = TGN.far; for (const t of UNITS) {
    if (!t.alive || t.falling || t === u || t.kind !== 'veh' || !isAir(t) || !enemyOf(u, t) || t.onGear) continue; const d = t.pos.distanceTo(o); if (d >= bd) continue; _tgA.copy(t.pos).sub(o).applyQuaternion(_tgQ); if (Math.abs(Math.atan2(_tgA.x, _tgA.z)) > D.az || _tgA.z < 0) continue; const e = Math.atan2(_tgA.y, Math.hypot(_tgA.x, _tgA.z)); if (e < D.el[0] || e > D.el[1]) continue; if (typeof fairFresh === 'function' && fairFresh(t)) continue; bd = d; b = t;
  } return b && losClear(o, b.pos) ? b : null;
}
function tgnStep(u, dt) {
  const D = TGN.T[u.type], m = u.m.tgn; if (!D || !m) return; const G = u.tgn || (u.tgn = { a: 0, e: 0, t: rand(0, 0.5), T: null, see: 0, n: D.n, b: 0, p: 0, r: 0, k: 0 }); if (!u.alive || u.falling || u.onGear || !(u.crew || u.player) || u.dmg && u.dmg.tgn >= 1) { G.T = null; return; }
  _tgQ.copy(u.root.quaternion).invert(); const o = m.g.getWorldPosition(_tgB); if ((G.t -= dt) <= 0) { G.t = 0.5; const T = tgnFind(u, D, o); if (T !== G.T) { G.T = T; G.see = rand(0.7, 1.6); G.wx = G.wy = 0; } }
  const T = G.T; let a = 0, e = 0, d = 0; if (T) { const p = unitCenter(T, V3()); d = p.distanceTo(o); const rel = T.vel || V3(); blLead(o, D.cal, p, rel); p.y += blDrop(D.cal, Math.min(1500, d)); _tgA.copy(p).sub(o).applyQuaternion(_tgQ); a = Math.atan2(_tgA.x, _tgA.z); e = Math.atan2(_tgA.y, Math.hypot(_tgA.x, _tgA.z)); }
  const s = TGN.turn * dt; G.a += clamp(clamp(a, -D.az, D.az) - G.a, -s, s); G.e += clamp(clamp(e, D.el[0], D.el[1]) - G.e, -s, s); m.yaw.rotation.y = G.a; m.pit.rotation.x = -G.e;
  if (!T || (G.see -= dt) > 0 || G.n <= 0) return; G.r -= dt; if ((G.p -= dt) > 0) return; if (G.b <= 0) { G.b = Math.floor(rand(10, 22)); const w = (0.019 + d * 0.000008) / (u.player ? 1.1 : DIFF.acc); G.wx = rand(-w, w); G.wy = rand(-w, w); }   // each burst lies a little off
  if (Math.abs(a - G.a) > 0.05 || Math.abs(e - G.e) > 0.05 || d > TGN.far) return;
  let n = 0; while (G.r <= 0 && G.b > 0 && n++ < 3) {
    G.r += 0.045; G.b--; G.n--; G.k ^= 1; const c = Math.cos(G.e + G.wy), dir = V3(Math.sin(G.a + G.wx) * c, Math.sin(G.e + G.wy), Math.cos(G.a + G.wx) * c).applyQuaternion(u.root.quaternion), q = V3(G.k ? D.w : -D.w, 0, D.r * 0.8 + D.len).applyMatrix4(m.pit.matrixWorld); const raw = BL.raw; BL.raw = true; try { fireBullet(q, dir, D.cal, u, 0.0045); } finally { BL.raw = raw; }
    muzzleFx(q, dir); if (G.b % 2) SND.shot(q, 'mg');
  }
  if (G.r < 0) G.r = 0; if (G.b <= 0) G.p = rand(0.5, 1.3);
}
{ const f = updateUnits; updateUnits = function (dt) { f(dt); if (GAME.state === 'menu') return; for (const u of UNITS) if (TGN.T[u.type] && !u.mirror && !u.remote) tgnStep(u, dt); }; }
// the gunner can be hit like the pilot: fire into the tail from close by. In the Tu-22M3 and the B-52 (radar: 1) he sits in front and works the turret from afar: there the turret itself is wrecked
{ const f = partHit; partHit = function (u, dmg, from, at) { f(u, dmg, from, at); const D = TGN.T[u.type]; if (!D || !u.alive || !at) return; const p = u.root.worldToLocal(_tgA.copy(at)); if (p.z < D.at[2] - 3.2 || Math.abs(p.x) > 1.3 || Math.abs(p.y - D.at[1]) > 1.7 || Math.random() < 0.35) return; const Q = u.dmg || (u.dmg = { wl: 0, wr: 0, tail: 0, eng: 0, tipL: 0, tipR: 0, fire: 0, engOut: 0, tailSoft: 0 }); const was = Q.tgn || 0; Q.tgn = Math.min(1, was + dmg / 170); if (was < 1 && Q.tgn >= 1 && u === PL.veh) HUD.msg(Lx(D.radar ? { ru: 'Хвостовая установка разбита', uk: 'Хвостову установку розбито', en: 'The tail turret is wrecked' } : { ru: 'Стрелок в хвосте убит', uk: 'Стрілець у хвості вбитий', en: 'The tail gunner is dead' })); }; }
// the men of the crew on the plan of the machine: [who, x, z] in halves of it
const TGN_CREW = { il28: { nav: [0, -0.9], tgn: [0, 0.84] }, tu95: { nav: [0.12, -0.68], tgn: [0, 0.93] }, tu22: { nav: [-0.1, -0.6], tgn: [0.1, -0.6] }, an12: { nav: [0, -0.9], tgn: [0, 0.93] }, il76: { nav: [0, -0.94], tgn: [0, 0.9] }, b52: { nav: [-0.03, -0.66], tgn: [0.03, -0.66] } };

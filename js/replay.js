'use strict';
// ======================= THE REPLAY OF ONE'S DEATH =======================
// The last seconds of the men and machines round the player are written down 15 times a second (RP.F, a ring). After death the loadout screen has a
// button: the battle stands still and the last five seconds run again, seen over the shoulder of the one who killed, slow at the end. Nothing of the
// battle is moved: only the drawn figures, put back afterwards; the dead are played by stand-ins. Not in a network game, which cannot stand still.
const RP = { N: 110, M: 96, K: 10, F: [], at: 0, n: 0, acc: 0, S: [], si: 0, body: null, dead: 0, by: null, run: null, hz: 1 / 15 };
for (let i = 0; i < RP.N; i++) RP.F.push({ t: -1, n: 0, u: new Array(RP.M), d: new Float32Array(RP.M * RP.K) });
for (let i = 0; i < 300; i++) RP.S.push({ t: -1, o: V3(), d: V3(), sh: null, b: false });
function rpWrite() {
  const B = PL.body, F = RP.F[RP.at], D = F.d, c = (PL.veh || B).pos; let n = 0; F.t = GAME.t; const put = (u, man) => {
    if (n >= RP.M) return; const i = n * RP.K; F.u[n++] = u; const p = u.pos; D[i] = p.x; D[i + 1] = p.y; D[i + 2] = p.z;
    if (man) { const me = u === B; D[i + 3] = me ? PL.yaw : u.yaw || 0; D[i + 4] = me ? clamp(PL.pitch, -0.7, 0.7) : u.pitch || 0; D[i + 5] = me ? Math.hypot(u.vel.x, u.vel.z) : u.spd || 0; D[i + 6] = (u.crouch || u.prone || me && (PL.crouchT || PL.proneT) ? 1 : 0) | (me || u.ai && u.ai.target ? 2 : 0) | (u.alive ? 0 : 4) | (u.swim ? 8 : 0) | (u.inVeh || me && (PL.veh || PL.ride) ? 16 : 0); }
    else { const q = u.root.quaternion; D[i + 3] = q.x; D[i + 4] = q.y; D[i + 5] = q.z; D[i + 6] = q.w; D[i + 7] = u.m.turret ? u.m.turret.rotation.y : 0; D[i + 8] = u.m.gun ? u.m.gun.rotation.x : 0; }
  };
  put(B, true); if (RP.by && RP.by !== B && UNITS.includes(RP.by)) put(RP.by, RP.by.kind === 'man');
  for (const u of UNITS) { if (u === B || u === RP.by || u.kind !== 'man' && u.kind !== 'veh') continue; const d = (u.pos.x - c.x) ** 2 + (u.pos.z - c.z) ** 2, T = u.ai && u.ai.target; if (d < 32400 || d < 1e6 && T && (T === B || T === PL.veh) || u === PL.veh) put(u, u.kind === 'man'); }
  F.n = n; RP.at = (RP.at + 1) % RP.N; RP.n = Math.min(RP.N, RP.n + 1);
}
{ const f = updatePlayer; updatePlayer = function (dt) {
  f(dt); const B = PL.body; if (!B || MP.on || GAME.state !== 'play') return; if (B !== RP.body) { RP.body = B; RP.n = 0; RP.dead = 0; RP.by = null; RP.acc = 0; }
  if (!B.alive) { if (!RP.dead) RP.dead = GAME.t; if (GAME.t > RP.dead + 1) return; } else RP.dead = 0; if ((RP.acc += dt) >= RP.hz) { RP.acc = Math.min(RP.hz, RP.acc - RP.hz); rpWrite(); }
}; }
const rpWho = u => u && u.inVeh ? u.inVeh : u;
{ const f = damage; damage = function (u, amount, kind, from, ...a) { const B = PL.body; if (B && u && (u === B || u === PL.veh) && B.alive && from && rpWho(from) !== B && rpWho(from) !== PL.veh && !MP.on) RP.by = rpWho(from); return f(u, amount, kind, from, ...a); }; }
{ const f = fireBullet; fireBullet = function (o, dir, cal, sh, ...a) { if (!RP.run && !MP.on && PL.body && Math.abs(o.x - PL.body.pos.x) < 700 && Math.abs(o.z - PL.body.pos.z) < 700) { const s = RP.S[RP.si = (RP.si + 1) % RP.S.length]; s.t = GAME.t; s.o.copy(o); s.d.copy(dir); s.sh = rpWho(sh); s.b = cal !== 'ak' && cal !== 'akm'; } return f(o, dir, cal, sh, ...a); }; }
// ---- playing it ----
const rpOk = () => !MP.on && GAME.loadRespawn && !GAME.loadFromPause && PL.body && PL.body === RP.body && RP.dead > 0 && RP.n > 20;
const RP_NAME = { ak: { ru: 'автоматчик', uk: 'автоматник', en: 'a rifleman' }, pkm: { ru: 'пулемётчик', uk: 'кулеметник', en: 'a machine gunner' }, svd: { ru: 'снайпер', uk: 'снайпер', en: 'a sniper' }, bur: { ru: 'снайпер', uk: 'снайпер', en: 'a sniper' }, rpg: { ru: 'гранатомётчик', uk: 'гранатометник', en: 'a grenadier' }, stinger: { ru: 'зенитчик', uk: 'зенітник', en: 'an anti-aircraft gunner' }, sg: { ru: 'боец с дробовиком', uk: 'боєць із дробовиком', en: 'a man with a shotgun' } };
const rpBox = document.createElement('div'); rpBox.style.cssText = 'position:fixed;left:0;right:0;bottom:7%;text-align:center;color:#f0e6cf;font:600 18px sans-serif;text-shadow:0 1px 4px #000;pointer-events:none;display:none;z-index:30;line-height:1.5'; document.body.appendChild(rpBox);
const rpBtn = document.createElement('button'); rpBtn.id = 'lRep'; rpBtn.style.display = 'none'; $('lGo').parentNode.insertBefore(rpBtn, $('lMenu')); rpBtn.onclick = () => rpStart();
{ const f = openLoadout; openLoadout = function (...a) { f(...a); rpBtn.textContent = '▶ ' + Lx({ ru: 'Повтор гибели', uk: 'Повтор загибелі', en: 'Watch the replay' }); rpBtn.style.display = rpOk() ? '' : 'none'; }; }
function rpStart() {
  if (!rpOk() || RP.run || GAME.state !== 'respawn') return; const L = []; for (let i = 0; i < RP.n; i++) L.push(RP.F[(RP.at - RP.n + i + RP.N * 2) % RP.N]); const t1 = RP.dead + 0.75, t0 = Math.max(L[0].t, RP.dead - 5), B = PL.body, G = new Map(), keep = new Map(); if (t1 - t0 < 1) return;
  const ghost = (u, side, w, look) => { const m = buildSoldier(side, w, look); scene.add(m.root); G.set(u, m); keep.set(u, { v: u.root.visible }); u.root.visible = false; return m; };
  { const C = CAMO[PL.camo]; ghost(B, PL.side, priSpec().ai || 'ak', { camo: PL.camo, hat: PL.char && PL.char.hat, ghillie: C && C.ghillie || PL.char && PL.char.ghillie }); }
  let k = 0; for (const F of L) if (F.t >= t0) for (let i = 1; i < F.n; i++) { const u = F.u[i]; if (keep.has(u)) continue; if (u.kind === 'man' && !u.alive && !(F.d[i * RP.K + 6] & 20) && k < 6) { k++; ghost(u, u.side, u.weapon || 'ak', u.look || {}); continue; } const R = u.root; keep.set(u, { v: R.visible, p: R.position.clone(), q: R.quaternion.clone(), tu: u.m.turret && u.m.turret.rotation.y, gu: u.kind === 'veh' && u.m.gun ? u.m.gun.rotation.x : null }); if (u.kind === 'man' && !u.alive) keep.get(u).skip = true; }
  const by = RP.by && L.some(F => F.t >= t0 && F.u.slice(0, F.n).includes(RP.by)) ? RP.by : null, lines = []; for (let i = 0; i < 14; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(6, 3)); const l = new THREE.Line(g, RP.lm || (RP.lm = new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.85 }))); l.frustumCulled = false; l.visible = false; scene.add(l); lines.push(l); }
  RP.run = { L, t0, t1, t: t0, G, keep, by, lines, fly: [], si: new Set(), i: 0, T: 0, fov: camera.fov, see: VIEW.root.visible, pos: new Map() }; VIEW.root.visible = false; GAME.state = 'replay'; show(null); $('hud').style.display = 'none';
  const d = by ? Math.round(V3().copy(by.pos).distanceTo(B.pos)) : 0, nm = by ? by.kind === 'man' ? Lx(RP_NAME[by.weapon] || RP_NAME.ak) : tr('veh_' + by.type) : ''; rpBox.textContent = ''; for (const [t, s] of [[(by ? Lx({ ru: 'Повтор. Тебя убил', uk: 'Повтор. Тебе вбив', en: 'Replay. Killed by' }) + ': ' + nm + ', ' + d + ' ' + tr('u_m') : Lx({ ru: 'Повтор твоей гибели', uk: 'Повтор твоєї загибелі', en: 'The replay of your death' })), 1], [Lx({ ru: 'любая клавиша — пропустить', uk: 'будь-яка клавіша — пропустити', en: 'any key to skip' }), 0.72]]) { const e = document.createElement('div'); e.textContent = t; e.style.fontSize = 18 * s + 'px'; rpBox.appendChild(e); } rpBox.style.display = 'block';
}
function rpEnd(back = true) {
  const R = RP.run; if (!R) return; RP.run = null; for (const m of R.G.values()) { scene.remove(m.root); m.root.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); }
  for (const [u, k] of R.keep) { u.root.visible = k.v; if (k.p) { u.root.position.copy(k.p); u.root.quaternion.copy(k.q); if (k.tu != null && u.m.turret) u.m.turret.rotation.y = k.tu; if (k.gu != null) u.m.gun.rotation.x = k.gu; } }
  for (const l of R.lines) { scene.remove(l); l.geometry.dispose(); } rpBox.style.display = 'none'; camera.fov = R.fov; camera.updateProjectionMatrix(); if (back && GAME.state === 'replay') { GAME.state = 'respawn'; show('mLoad'); }
}
const _rpA = new THREE.Quaternion(), _rpB = new THREE.Quaternion(), _rpV = V3(), _rpW = V3();
function rpStep(dt) {
  const R = RP.run; if (!R) return; if (GAME.state !== 'replay' || !PL.body) return rpEnd(false); const k = R.t > RP.dead - 0.45 ? 0.28 : 1, h = Math.min(0.05, dt || 0) * k; R.t += h; R.T += dt || 0; if (R.t >= R.t1) return rpEnd();
  while (R.i < R.L.length - 2 && R.L[R.i + 1].t <= R.t) R.i++; const A = R.L[R.i], Z = R.L[R.i + 1], q = clamp((R.t - A.t) / Math.max(1e-3, Z.t - A.t), 0, 1), K = RP.K, seen = new Set();
  for (let i = 0; i < A.n; i++) {
    const u = A.u[i], s = R.keep.get(u); if (!s || s.skip) continue; seen.add(u); let j = Z.u[i] === u && i < Z.n ? i : -1; if (j < 0) for (let n = 0; n < Z.n; n++) if (Z.u[n] === u) { j = n; break; } const a = i * K, b = j < 0 ? a : j * K, E = j < 0 ? A.d : Z.d, D = A.d, P = R.pos.get(u) || R.pos.set(u, V3()).get(u); P.set(lerp(D[a], E[b], q), lerp(D[a + 1], E[b + 1], q), lerp(D[a + 2], E[b + 2], q));
    if (u.kind === 'man') { const m = R.G.get(u) || u.m, root = m.root || u.root, fl = D[a + 6]; root.visible = !(fl & 16); if (!root.visible) continue; root.position.copy(P); root.rotation.set(0, angLerp(D[a + 3], E[b + 3], q), 0); animSoldier(m, h, lerp(D[a + 5], E[b + 5], q), !!(fl & 1), lerp(D[a + 4], E[b + 4], q), !!(fl & 2), !!(fl & 4) || u === PL.body && R.t >= RP.dead, !!(fl & 8)); }
    else { u.root.position.copy(P); _rpA.set(D[a + 3], D[a + 4], D[a + 5], D[a + 6]); _rpB.set(E[b + 3], E[b + 4], E[b + 5], E[b + 6]); u.root.quaternion.copy(_rpA).slerp(_rpB, q); if (u.m.turret) u.m.turret.rotation.y = angLerp(D[a + 7], E[b + 7], q); if (u.m.gun) u.m.gun.rotation.x = lerp(D[a + 8], E[b + 8], q); }
  }
  for (const [u, m] of R.G) if (!seen.has(u)) m.root.visible = false;
  // the shots
  for (const s of RP.S) if (s.t >= R.t - h - 1e-6 && s.t < R.t && !R.si.has(s)) { R.si.add(s); muzzleFx(s.o, s.d, s.b); SND.shot(s.o, s.b ? 'mg' : 'ak'); if (R.fly.length < R.lines.length) R.fly.push({ s, g: 0 }); } for (const l of R.lines) l.visible = false;
  R.fly = R.fly.filter(e => (e.g += 700 * h) < 650); R.fly.forEach((e, i) => { const l = R.lines[i], p = l.geometry.attributes.position, a = Math.max(0, e.g - 9); p.setXYZ(0, e.s.o.x + e.s.d.x * a, e.s.o.y + e.s.d.y * a, e.s.o.z + e.s.d.z * a); p.setXYZ(1, e.s.o.x + e.s.d.x * e.g, e.s.o.y + e.s.d.y * e.g, e.s.o.z + e.s.d.z * e.g); p.needsUpdate = true; l.visible = true; });
  // the camera: behind him who killed, closing in on the player; without one, round the player
  const me = R.pos.get(PL.body), by = R.by && R.pos.get(R.by), g = _rpV.copy(me).setY(me.y + (R.t > RP.dead ? 0.6 : 1.15)), c = camera.position; let far = 0;
  if (by && seen.has(R.by) && by.distanceTo(me) > 2.5) {
    const d = _rpW.copy(g).sub(by).setY(0).normalize(), man = R.by.kind === 'man', H = man ? 1.85 : (R.by.m.half ? R.by.m.half.y * 2 : 3) + 2.5, bk = man ? 1.7 : (R.by.m.half ? R.by.m.half.z : 4) + 7, x = by.x + d.z * -(man ? 0.5 : 0), z = by.z + d.x * (man ? 0.5 : 0); let w = bk; if (man) { const o = V3(x, by.y + H, z), r = rayBld(o, V3(-d.x, 0, -d.z), bk + 0.3); if (r && r.t !== undefined) w = Math.max(0.05, r.t - 0.3); else if (typeof r === 'number' && r >= 0) w = Math.max(0.05, Math.min(bk, r - 0.3)); }
    c.set(x - d.x * w, by.y + H, z - d.z * w); far = c.distanceTo(g); if (!man) c.y = Math.max(c.y, heightAt(c.x, c.z) + 2);
  } else { const a = R.T * 0.35 + 0.8; c.set(me.x + Math.cos(a) * 6.5, me.y + 3, me.z + Math.sin(a) * 6.5); c.y = Math.max(c.y, heightAt(c.x, c.z) + 0.6); }
  const want = far > 12 ? clamp(2 * Math.atan(3.4 / far) * 180 / Math.PI, 5, 55) : 55; camera.fov = lerp(55, want, smooth(0.9, 2.4, R.T)); camera.updateProjectionMatrix(); camera.rotation.z = 0; camera.lookAt(g); camera.updateMatrixWorld(true); followSun(me); guard('fx', () => updateFx(h));
}
{ const f = renderFrame; renderFrame = function (dt) { if (RP.run) guard('replay', () => rpStep(dt)); return f(dt); }; }
for (const e of ['keydown', 'mousedown', 'touchstart']) addEventListener(e, v => { if (RP.run && RP.run.T > 0.4) { v.preventDefault && v.cancelable && v.preventDefault(); rpEnd(); } }, { capture: true, passive: false });
{ const f = clearWorld; clearWorld = function () { rpEnd(false); RP.body = null; RP.n = 0; RP.by = null; for (const F of RP.F) F.u.fill(null); for (const s of RP.S) { s.sh = null; s.t = -1; } f(); }; }

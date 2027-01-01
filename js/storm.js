'use strict';
// ======================= STORMING A HOUSE =======================
// The second special mission (sortie.js): one entrance of a five-storey block in Kabul, a dozen men in its flats, on the stairs and at its windows.
// The flats have doors: E kicks one in, a blast near it too. Three soldiers go with the player floor by floor and take the rooms he does not.
// A man inside (u.hc) stands at a node {k floor, s side (0 the hall), b back room, p his own spot} and walks between nodes through the doorways and
// up the stairs (hcWay); shooting is that of any soldier, only his place is put back after it. All are the host's own, there is no network here.
const HC = { O: null, D: [], lives: 3, was: null, mute: false, t: 0, seen: null, left: 0, say: {} };
const hcPost = (O, n, i) => { const s = n.s, a = O.wa, F = O.hD; const L = !s ? [[(i - 1) * 0.75, a + 1.7 + (i % 2) * 0.7]] : n.b ? [[s * 2.2, a + 1.05], [s * 2.2, a - 0.3], [s * 2.6, a - 1.1 - i * 0.25]] : [[s * 2.2, a + 1.05], [s * 2.2, F - 2.2 - i * 0.4]]; if (n.p) { if (!s) L.length = 0; L.push(n.p); } return L; };
function hcWay(O, from, to, i) {
  const c = [0, O.wa + 1.05], out = [[0, O.hD + 1.3], [0, O.hD - 1], c], k0 = from ? from.k : 0, k1 = to ? to.k : 0; let L = from ? [...hcPost(O, from, i).reverse(), c] : out.slice();
  L = L.concat(k1 >= k0 ? cfUp(O, k0, k1) : cfUp(O, k1, k0).reverse()); L = L.concat(to ? [...(k0 !== k1 ? [c] : []), ...hcPost(O, to, i)] : out.slice().reverse()); return L.map(([u, w]) => cfW(O, u, w));
}
const hcYaw = (u, p) => Math.atan2(-(p[0] - u.pos.x), -(p[1] - u.pos.z));
const hcDoor = (k, s) => HC.D.find(d => d.k === k && d.s === s);
const hcOpen = (k, s) => { if (!s) return true; const d = hcDoor(k, s); return !d || d.open; };
// ---- the doors ----
function hcHang(O) {
  const wood = MAT.wood, steel = M.steel || M.black;
  for (let k = 0; k < O.n; k++) for (const s of [-1, 1]) {
    const a = O.wa, y = CT.y + k * CT_FL, P = (u, w) => O.W(O.U + u, w, 0), h = P(s * 1.6, a + 1.6), e = P(s * 1.6, a + 0.5), r = P(s * 2.6, a + 1.6), dx = e[0] - h[0], dz = e[2] - h[2], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), nx = r[0] - h[0], nz = r[2] - h[2];
    const g = new THREE.Group(), b = grp(g); part(b, BOX(L - 0.03, 2.06, 0.05), wood, L / 2, 1.05, 0); for (const v of [0.55, 1.5]) part(b, BOX(L - 0.34, 0.7, 0.066), wood, L / 2, v, 0); part(b, BOX(0.13, 0.03, 0.14), steel, L - 0.14, 1.03, 0); part(b, BOX(0.05, 0.2, 0.062), steel, L - 0.1, 1.03, 0);
    g.position.set(h[0], y + (k ? 0 : 0.12), h[2]); g.rotation.y = ry; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g);
    const sub = { x0: Math.min(h[0], e[0]) - 0.04, x1: Math.max(h[0], e[0]) + 0.04, z0: Math.min(h[2], e[2]) - 0.04, z1: Math.max(h[2], e[2]) + 0.04, y0: y, y1: y + 2.1, kind: 'house', hcd: 1 }; O.subs.push(sub);
    HC.D.push({ k, s, g, ry, sub, open: false, e: 0, v: 0, sg: dz / L * nx - dx / L * nz > 0 ? 1 : -1, x: (h[0] + e[0]) / 2, y: y + 1, z: (h[2] + e[2]) / 2, t: -99 });
  }
}
function hcKick(d, hard) {
  if (!d || d.open) return; d.open = true; d.t = GAME.t; d.v = hard ? 16 : 9; HC.O.subs = HC.O.subs.filter(b => b !== d.sub); const p = V3(d.x, d.y, d.z); SND.clank(p); const s = AU.ctx && spot(p, 1.4, 60); if (s) { burst(s.n, s.t, 'lowpass', 300, 1, 0.3, 1.2, 0.002); burst(s.n, s.t + 0.02, 'bandpass', 1300, 1.5, 0.16, 0.6, 0.002); }
  for (let i = 0; i < 8; i++) SMOKE.add(d.x + rand(-0.3, 0.3), d.y + rand(-0.9, 0.9), d.z + rand(-0.3, 0.3), rand(-0.5, 0.5), rand(0, 0.4), rand(-0.5, 0.5), rand(0.8, 1.6), 0.15, 0.7, 0xb8aa92, 0xc8bca6, 0.35, 0, 1.5, 0);
}
{ const f = blast; blast = function (p, size, radius, ...a) { const r = f(p, size, radius, ...a); if (HC.O && radius >= 3) for (const d of HC.D) if (!d.open && Math.hypot(d.x - p.x, d.y - p.y, d.z - p.z) < Math.min(4, radius * 0.5)) hcKick(d, true); return r; }; }
function hcClear() {
  for (const d of HC.D) scene.remove(d.g); if (HC.O) { HC.O.subs = HC.O.subs.filter(b => !b.hcd); HC.O.shut = false; for (const R of [...(HC.O.ci || [])]) if (R) { ciDrop(R); const i = CI.L.indexOf(R); if (i >= 0) CI.L.splice(i, 1); } } HC.D = []; HC.O = null;
}
// ---- the house and the men in it ----
function hcSetup(M) {
  const side = M.side, E = other(side); let O = null, bd = 1e9; for (const o of CT.O) { if (o.site || o.n !== 5 || o.hD !== 6 || ctGone(o)) continue; const d = Math.hypot(o.x - CT.x, o.z - CT.z); if (d < bd) { bd = d; O = o; } }
  hcClear(); Object.assign(HC, { O, lives: 3, was: null, t: 0, seen: new Set(), left: 0, say: {}, pk: null }); SO.out = null; O.shut = true; for (const R of [...(O.ci || [])]) if (R) { ciDrop(R); const i = CI.L.indexOf(R); if (i >= 0) CI.L.splice(i, 1); } hcHang(O);
  const F = O.hD, a = O.wa, L = [], W = (k, s) => ({ k, s, b: 0, p: [s * 3.2, F - 0.78], win: 1 }), room = (k, s) => ({ k, s, b: 0, p: [s * 2.3, F - 1.5] }), back = (k, s) => ({ k, s, b: 1, p: [s * 2.9, -F + 2.4] }), hall = k => ({ k, s: 0, p: [rand(-0.7, 0.7), F - 1.2] }), c = () => Math.random() < 0.5 ? -1 : 1;
  { const s = c(); L.push(back(0, s), W(1, c()), hall(1), W(2, c())); } for (let k = 1; k < 5; k++) { const s = c(); L.push(Math.random() < 0.5 ? back(k, s) : room(k, s)); } L.push(back(2, c()), hall(3), W(3, c()), room(4, 1), back(4, -1)); const used = new Set(), K = ['ak', 'ak', 'sg', 'ak', 'pkm', 'ak'];
  let i = 0; for (const n of L) { const key = n.k + ',' + n.s + ',' + (n.b || 0); if (used.has(key)) continue; used.add(key); const p = cfW(O, n.p[0], n.p[1]), u = soMan(E, p[0], p[1], K[i % 6], { mode: 'hold' }); u.hc = { at: n, way: null, i: 0, n: i % 3, al: false, t: 0, bold: i % 3 === 0, foe: 1 }; u.pos.y = CT.y + n.k * CT_FL + (n.k ? 0 : 0.12); u.root.position.copy(u.pos); const q = n.win ? cfW(O, n.p[0], F + 9) : n.s ? n.b ? cfW(O, n.s * 2.2, a + 0.3) : cfW(O, n.s * 1.6, a + 1.05) : cfW(O, 0, a); u.hc.yaw = u.yaw = hcYaw(u, q); i++; }
  for (const s of [-1, 1]) { const p = cfW(O, s * 2.6, F + 2), u = soMan(E, p[0], p[1], 'ak', { mode: 'hold' }); u.yaw = hcYaw(u, cfW(O, s * 3, F + 20)); }
  const st = cfW(O, O.U > 0 ? -24 : 24, F + 3.4), q = freeSpot(st[0], st[1], 2), d = cfW(O, 0, F);   // along the wall, under the windows
  SO.start = { x: q.x, z: q.z, r: 2, to: { x: d[0], z: d[1] } }; SO.at = V3(d[0], CT.y, d[1]);
}
function hcSpawned(M) {
  const B = PL.body; let L = UNITS.filter(u => u.esc && u.alive); if (HC.was && HC.was !== B) { HC.lives--; } if (!HC.was) { L = ['ak', 'ak', 'sg'].map((w, i) => { const u = soMan(M.side, B.pos.x + (i - 1) * 1.8, B.pos.z + 2, w, { mode: 'follow', leader: B, off: V3((i - 1) * 2, 0, 2.5) }); u.esc = i + 1; return u; }); }
  HC.was = B; for (const u of L) { u.ai.leader = B; } PL.grenades = Math.max(PL.grenades, 6); HC.pk = null;
}
// where the player is: null in the street
function hcNode(p) {
  const O = HC.O; if (cfAt(p) !== O) return null; const [u0, w] = O.loc(p), u = u0 - O.U, k = clamp(Math.floor((p.y - CT.y + 0.4) / CT_FL), 0, O.n - 1); return Math.abs(u) < 1.6 ? { k, s: 0, b: 0 } : { k, s: u > 0 ? 1 : -1, b: w < O.wa + 0.3 ? 1 : 0 };
}
const hcKey = n => n.k + ',' + n.s + ',' + (n.b || 0);
function hcGo(u, to) { const h = u.hc; h.way = hcWay(HC.O, h.at, to, h.n); h.i = 0; h.to = to; }
function hcMates() {
  const B = PL.body, O = HC.O; if (!B || !B.alive) return; const P = hcNode(B.pos); if (P) { HC.pk = P.k; if (P.s) HC.seen.add(hcKey(P)); } const hot = PL.lastShot < 4 || P && P.s !== 0;
  for (const u of UNITS) {
    if (!u.esc || !u.alive || u.kb) continue; let h = u.hc; if (!P) { if (!h) { if (u.ai.mode !== 'follow') Object.assign(u.ai, { mode: 'follow', leader: B, off: V3((u.esc - 2) * 2, 0, 2.5), goal: null }); } else if (!h.way) { if (h.at) hcGo(u, null); else { u.hc = null; } } continue; }
    if (!h) { h = u.hc = { at: null, way: null, i: 0, n: u.esc - 1, yaw: 0 }; } if (h.way) continue; if (h.at && h.at.s) HC.seen.add(hcKey(h.at));
    let to = null; if (hot && h.at && h.at.k === P.k) { const busy = new Set(UNITS.filter(q => q.esc && q !== u && q.hc && q.hc.to).map(q => hcKey(q.hc.to))); for (const s of P.s ? [-P.s, P.s] : [-1, 1]) for (const b of [0, 1]) { const n = { k: P.k, s, b }, y = hcKey(n); if (to || HC.seen.has(y) || busy.has(y) || P.s === s && P.b === b) continue; if (!hcOpen(P.k, s) && !HC.D.some(d => d.k === P.k && d.open)) continue; to = n; } }   // they take the flats once the player has begun with the floor
    if (!to && (!h.at || h.at.k !== P.k || h.at.s && !hot)) to = { k: P.k, s: 0, b: 0 }; if (to) { hcGo(u, to); } else if (h.at) { const d = HC.D.find(q => q.k === h.at.k && q.s === (h.n % 2 ? 1 : -1)); if (d && !h.at.s) h.yaw = hcYaw(u, [d.x, d.z]); }
  }
}
function hcFoes() {
  const B = PL.body, O = HC.O, P = B && B.alive ? hcNode(B.pos) : null;
  for (const u of UNITS) {
    const h = u.hc; if (!h || !h.foe || !u.alive || h.way) continue; const d = hcDoor(h.at.k, h.at.s), open = !d || d.open;
    if (!h.al && (d && d.open || B && PL.lastShot < 0.7 && B.pos.distanceTo(u.pos) < 12 || P && P.k === h.at.k)) { h.al = true; h.t = rand(3, 9); if (!h.at.win && h.at.s) h.yaw = hcYaw(u, h.at.b ? cfW(O, h.at.s * 2.2, O.wa + 0.3) : cfW(O, h.at.s * 1.6, O.wa + 1.05)); else if (h.at.win && open) h.yaw = hcYaw(u, cfW(O, h.at.s * 1.6, O.wa + 1.05)); }
    if (h.al && h.bold && P && open && (h.t -= 0.5) <= 0 && Math.abs(P.k - h.at.k) <= 1 && !(h.at.s === 0 && h.at.k === P.k)) { h.t = rand(8, 16); h.bold = Math.random() < 0.5; hcGo(u, { k: P.k, s: 0, b: 0 }); h.yaw = 0; }
  }
}
{ const f = animSoldier; animSoldier = function (...a) { return HC.mute ? undefined : f(...a); }; }
{ const f = updateMan; updateMan = function (u, dt) {
  const h = u.hc, O = HC.O; if (!h || !O) return f(u, dt); if (!u.alive || u.inVeh) { return f(u, dt); } const A = u.ai, x = u.pos.x, y = u.pos.y, z = u.pos.z;
  if (!h.at && h.way && h.i === 0 && !u.kb) { const p = h.way[0], d = Math.hypot(p[0] - x, p[1] - z); if (d > 1.4) { A.mode = 'advance'; A.goal = V3(p[0], 0, p[1]); A.leader = null; f(u, dt); return; } }   // across the yard to the entrance
  A.mode = 'hold'; A.goal = null; (A.home || (A.home = V3())).set(x, 0, z); if (u.kb) u.kb.x = u.kb.z = 0; const go = h.way && !u.kb; A.stand = !h.foe || h.n !== 1; HC.mute = go && !(A.target && !(A.lostT > 0.4)); try { f(u, dt); } finally { HC.mute = false; }
  if (!u.alive) return; cfPut(u, x, y, z); if (u.kb) return; const near = camera.position.distanceToSquared(u.pos) < 200 * 200;
  if (A.target && A.target.alive && !(A.lostT > 0.4)) { h.see = GAME.t; return; } if (!h.way) { if (!A.target) u.yaw = angLerp(u.yaw, h.yaw + Math.sin(GAME.t * 0.6 + u.id) * 0.25, Math.min(1, dt * 4)); u.root.rotation.y = u.yaw; return; }
  const p = h.way[h.i]; if (!p) { h.at = h.to; h.way = null; h.to = null; if (!h.at) { u.hc = null; } return; }
  { const X = p[0], Z = p[1]; for (const d of HC.D) if (!d.open && Math.abs(d.y - 1 - u.pos.y) < 1 && Math.hypot(d.x - u.pos.x, d.z - u.pos.z) < 0.95 && (X - u.pos.x) * (d.x - u.pos.x) + (Z - u.pos.z) * (d.z - u.pos.z) > 0) { const n = h.to || h.at; if (n && (n.s === d.s && n.k === d.k || h.at && h.at.s === d.s && h.at.k === d.k)) { h.kt = (h.kt || 0) + dt; if (h.kt > 0.5) { h.kt = 0; hcKick(d); } u.spd = 0; cfDraw(u, dt, near); return; } } }
  const v = h.foe ? 2.6 : 3.2, dx = p[0] - u.pos.x, dz = p[1] - u.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 0.02) { u.pos.x += dx / d * s; u.pos.z += dz / d * s; u.moveYaw = Math.atan2(-dx, -dz); u.yaw = angLerp(u.yaw, u.moveYaw, Math.min(1, dt * 9)); } u.pos.y = cfAt(u.pos) === O ? ctFloor(O, u.pos.x, u.pos.z, u.pos.y) : heightAt(u.pos.x, u.pos.z); u.spd = v; u.crouch = false; if (d < 0.12) h.i++; cfDraw(u, dt, near);
}; }
function hcTick(dt) {
  const M = MISSION, O = HC.O; for (const d of HC.D) if (d.open && d.e < 1) { d.e = Math.min(1, d.e + d.v * dt * (1 - d.e * 0.7) * 0.4 + dt * 0.3); d.g.rotation.y = d.ry + d.sg * 2.75 * d.e; }
  M.use = q => { let b = null; for (const d of HC.D) { if (d.open || Math.abs(d.y - 1 - q.y) > 1) continue; const e = Math.hypot(d.x - q.x, d.z - q.z); if (e < 1.5 && (!b || e < b.d)) b = { kind: 'mission', d: e, time: 0.45, label: Lx({ ru: 'выбить дверь', uk: 'вибити двері', en: 'kick the door in' }), done: () => { hcKick(d, true); PL.recoil = Math.max(PL.recoil || 0, 0.02); } }; } return b; };
  if ((HC.t -= dt) > 0) return; HC.t = 0.5; if (ctGone(O)) return M.fail(''); hcMates(); hcFoes(); const E = UNITS.filter(u => u.solo && u.alive && u.side !== M.side); HC.left = E.length; SO.out = Lx({ ru: 'осталось врагов', uk: 'лишилось ворогів', en: 'enemies left' }) + ' ' + E.length;
  if (PL.body && !PL.body.alive && HC.lives <= 1 && !(MISSION.respawnT < 3)) return M.fail(Lx({ ru: 'Штурм сорвался: жизни кончились', uk: 'Штурм зірвався: життя скінчились', en: 'The assault has failed: no lives left' }));
  if (!E.length) { HUD.radio(Lx({ ru: 'Дом чист. Хорошая работа!', uk: 'Будинок чистий. Гарна робота!', en: 'The house is clear. Good work!' })); return M.win(); } if (E.length <= 3 && !HC.say.few) { HC.say.few = 1; HUD.radio(Lx({ ru: 'Осталось немного, метка показывает где.', uk: 'Лишилось небагато, мітка показує де.', en: 'Only a few left, the marker shows where.' })); }
}
const hcHud = () => `🚪 ${Lx({ ru: 'Врагов', uk: 'Ворогів', en: 'Enemies' })} ${HC.left} · ❤ ${HC.lives}`;
const hcGoals = () => { const P = PL.body && hcNode(PL.body.pos); return [{ text: Lx({ ru: 'Войди в подъезд', uk: 'Зайди в під’їзд', en: 'Enter the house' }), done: !!P }, { text: Lx({ ru: 'Очисти дом, врагов', uk: 'Очисти будинок, ворогів', en: 'Clear the house, enemies' }) + ': ' + HC.left, done: HC.left === 0 }].concat(P ? [{ text: Lx({ ru: 'Этаж', uk: 'Поверх', en: 'Floor' }) + ' ' + (P.k + 1), done: !UNITS.some(u => u.hc && u.hc.foe && u.alive && u.hc.at.k === P.k) }] : []); };
function hcMark() { const B = PL.body; if (!B || !HC.O) return null; if (HC.left <= 3) { let b = null, bd = 1e9; for (const u of UNITS) if (u.solo && u.alive && u.side !== MISSION.side) { const d = u.pos.distanceTo(B.pos); if (d < bd) { bd = d; b = u; } } if (b) return V3().copy(b.pos); } return hcNode(B.pos) ? null : SO.at; }
{ const f = playerKey; playerKey = function (c) { if (soOn('storm') && ['KeyB', 'KeyN', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyY'].includes(c)) { if (GAME.state === 'play') HUD.msg(Lx({ ru: 'Тут живут люди: только свои силы', uk: 'Тут живуть люди: лише свої сили', en: 'People live here: you are on your own' })); return; } return f(c); }; }
